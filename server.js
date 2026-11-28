require('dotenv').config();
const crypto = require('crypto');
const path = require('path');
const express = require('express');
const bcrypt = require('bcryptjs');
const { pool, ensureAuthColumns } = require('./db');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const SESSION_COOKIE = 'citac_session';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const SESSION_SECRET = process.env.SESSION_SECRET ||
    crypto.createHash('sha256').update(process.env.DATABASE_URL || 'citac-dev-secret').digest('hex');

// Mapeamento estrito de tipo de conta para evitar interpolação dinâmica de nomes de tabela
const ACCOUNT_TABLES = {
    aluno: 'usuario_aluno',
    professor: 'usuario_prof'
};

const BLOCKED_STATIC_PATHS = new Set([
    '/.env',
    '/.gitignore',
    '/schema.sql',
    '/package.json',
    '/package-lock.json',
    '/server.js',
    '/db.js',
    '/vercel.json'
]);

app.use(express.json({ limit: '5mb' }));

// Impede exposição de arquivos de configuração e backend pela rota estática
app.use((req, res, next) => {
    if (BLOCKED_STATIC_PATHS.has(req.path.toLowerCase())) {
        return res.status(404).send('Não encontrado');
    }
    return next();
});

app.use(express.static(path.join(__dirname)));

// Garante que as colunas existam no banco antes de processar rotas /api na Vercel
let dbInitialized = false;
async function initDbOnce() {
    if (!dbInitialized) {
        await ensureAuthColumns();
        dbInitialized = true;
    }
}

app.use('/api', async (req, res, next) => {
    try {
        await initDbOnce();
        return next();
    } catch (err) {
        console.error('Erro ao conectar/inicializar o banco:', err);
        return res.status(500).json({ erro: 'Falha na conexão com o banco de dados.' });
    }
});

function resolveAccountTable(tipo) {
    if (typeof tipo !== 'string' || !Object.prototype.hasOwnProperty.call(ACCOUNT_TABLES, tipo)) {
        return null;
    }
    return ACCOUNT_TABLES[tipo];
}

function signSession(payload) {
    const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
    const sig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
    return `${data}.${sig}`;
}

function verifySession(token) {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;

    const [data, sig] = parts;
    const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(data).digest('base64url');
    const sigBuf = Buffer.from(sig);
    const expectedBuf = Buffer.from(expectedSig);

    if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
        return null;
    }

    try {
        const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
        if (!parsed || typeof parsed.exp !== 'number' || Date.now() > parsed.exp) {
            return null;
        }
        if (parsed.tipo === 'visitante') {
            return { tipo: 'visitante', exp: parsed.exp };
        }
        if (!resolveAccountTable(parsed.tipo) || !Number.isInteger(parsed.id)) {
            return null;
        }
        return parsed;
    } catch {
        return null;
    }
}

function parseCookies(cookieHeader) {
    const cookies = {};
    if (!cookieHeader) return cookies;

    for (const pair of cookieHeader.split(';')) {
        const idx = pair.indexOf('=');
        if (idx === -1) continue;
        const key = pair.slice(0, idx).trim();
        const val = pair.slice(idx + 1).trim();
        cookies[key] = decodeURIComponent(val);
    }
    return cookies;
}

function setSessionCookie(res, user) {
    const token = signSession({
        id: user.id,
        tipo: user.tipo,
        exp: Date.now() + SESSION_TTL_MS
    });

    res.cookie(SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: SESSION_TTL_MS,
        path: '/'
    });
}

function clearSessionCookie(res) {
    res.clearCookie(SESSION_COOKIE, { path: '/' });
}

function requireAuth(req, res, next) {
    const cookies = parseCookies(req.headers.cookie);
    const session = verifySession(cookies[SESSION_COOKIE]);
    if (!session) {
        return res.status(401).json({ erro: 'Sessão inválida ou expirada.' });
    }
    req.sessionUser = session;
    return next();
}

app.post('/api/cadastro', async (req, res) => {
    try {
        const { nome, email, telefone, senha, confirmarSenha, tipo } = req.body || {};
        const table = resolveAccountTable(tipo);

        if (!table) {
            return res.status(400).json({ erro: 'Selecione o tipo de conta: Aluno ou Professor.' });
        }

        const nomeLimpo = typeof nome === 'string' ? nome.trim() : '';
        const emailLimpo = typeof email === 'string' ? email.trim().toLowerCase() : '';
        const telefoneLimpo = typeof telefone === 'string' && telefone.trim() ? telefone.trim() : null;

        if (!nomeLimpo || nomeLimpo.length > 255) {
            return res.status(400).json({ erro: 'Informe um nome válido (até 255 caracteres).' });
        }
        if (!emailLimpo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo) || emailLimpo.length > 255) {
            return res.status(400).json({ erro: 'Informe um e-mail válido.' });
        }
        if (telefoneLimpo && telefoneLimpo.length > 16) {
            return res.status(400).json({ erro: 'O telefone deve ter no máximo 16 caracteres.' });
        }
        if (typeof senha !== 'string' || senha.length < 6) {
            return res.status(400).json({ erro: 'A senha deve ter pelo menos 6 caracteres.' });
        }
        if (senha !== confirmarSenha) {
            return res.status(400).json({ erro: 'As senhas não coincidem.' });
        }

        // Verifica se o e-mail já existe em qualquer uma das duas tabelas de usuário
        const existingCheck = await pool.query(
            `SELECT 'aluno' AS tipo FROM usuario_aluno WHERE email = $1
             UNION ALL
             SELECT 'professor' AS tipo FROM usuario_prof WHERE email = $1
             LIMIT 1`,
            [emailLimpo]
        );

        if (existingCheck.rows.length > 0) {
            return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' });
        }

        const senhaHash = await bcrypt.hash(senha, 10);

        const insertResult = await pool.query(
            `INSERT INTO ${table} (nome, email, telefone, senha_hash)
             VALUES ($1, $2, $3, $4)
             RETURNING id, nome, email, telefone`,
            [nomeLimpo, emailLimpo, telefoneLimpo, senhaHash]
        );

        const created = { ...insertResult.rows[0], tipo };
        setSessionCookie(res, created);

        return res.status(201).json({
            mensagem: 'Cadastro realizado com sucesso!',
            usuario: created
        });
    } catch (err) {
        if (err.code === '23505') {
            return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' });
        }
        console.error('Erro em POST /api/cadastro:', err);
        return res.status(500).json({ erro: 'Erro interno ao cadastrar usuário.' });
    }
});

app.post('/api/login', async (req, res) => {
    try {
        const { email, senha, tipo } = req.body || {};
        const table = resolveAccountTable(tipo);

        if (!table) {
            return res.status(400).json({ erro: 'Selecione o tipo de conta: Aluno ou Professor.' });
        }

        const emailLimpo = typeof email === 'string' ? email.trim().toLowerCase() : '';
        if (!emailLimpo || typeof senha !== 'string' || !senha) {
            return res.status(400).json({ erro: 'Informe e-mail e senha.' });
        }

        const result = await pool.query(
            `SELECT id, nome, email, telefone, senha_hash
             FROM ${table}
             WHERE email = $1
             LIMIT 1`,
            [emailLimpo]
        );

        if (result.rows.length === 0) {
            return res.status(401).json({ erro: 'E-mail, senha ou tipo de conta inválidos.' });
        }

        const user = result.rows[0];
        if (!user.senha_hash) {
            return res.status(401).json({ erro: 'Esta conta ainda não possui senha configurada.' });
        }

        const senhaValida = await bcrypt.compare(senha, user.senha_hash);
        if (!senhaValida) {
            return res.status(401).json({ erro: 'E-mail, senha ou tipo de conta inválidos.' });
        }

        const usuario = {
            id: user.id,
            nome: user.nome,
            email: user.email,
            telefone: user.telefone,
            tipo
        };

        setSessionCookie(res, usuario);
        return res.json({ mensagem: 'Login realizado com sucesso!', usuario });
    } catch (err) {
        console.error('Erro em POST /api/login:', err);
        return res.status(500).json({ erro: 'Erro interno ao fazer login.' });
    }
});

app.post('/api/visitante', (req, res) => {
    const token = signSession({
        tipo: 'visitante',
        exp: Date.now() + SESSION_TTL_MS
    });

    res.cookie(SESSION_COOKIE, token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: SESSION_TTL_MS,
        path: '/'
    });

    return res.json({
        mensagem: 'Entrando como visitante...',
        usuario: { id: null, nome: 'Visitante', email: null, telefone: null, tipo: 'visitante' }
    });
});

app.post('/api/logout', (req, res) => {
    clearSessionCookie(res);
    return res.json({ mensagem: 'Sessão encerrada.' });
});

app.get('/api/me', requireAuth, async (req, res) => {
    try {
        const { id, tipo } = req.sessionUser;
        if (tipo === 'visitante') {
            return res.json({
                usuario: { id: null, nome: 'Visitante', email: null, telefone: null, tipo: 'visitante' }
            });
        }
        const table = resolveAccountTable(tipo);

        const result = await pool.query(
            `SELECT id, nome, email, telefone
             FROM ${table}
             WHERE id = $1
             LIMIT 1`,
            [id]
        );

        if (result.rows.length === 0) {
            clearSessionCookie(res);
            return res.status(401).json({ erro: 'Usuário não encontrado.' });
        }

        return res.json({ usuario: { ...result.rows[0], tipo } });
    } catch (err) {
        console.error('Erro em GET /api/me:', err);
        return res.status(500).json({ erro: 'Erro interno ao buscar perfil.' });
    }
});

app.put('/api/me', requireAuth, async (req, res) => {
    try {
        const { id, tipo } = req.sessionUser;
        if (tipo === 'visitante') {
            return res.status(403).json({ erro: 'Visitantes não possuem conta para alterar.' });
        }
        const table = resolveAccountTable(tipo);
        const { nome, telefone } = req.body || {};

        const nomeLimpo = typeof nome === 'string' ? nome.trim() : '';
        const telefoneLimpo = typeof telefone === 'string' && telefone.trim() ? telefone.trim() : null;

        if (!nomeLimpo || nomeLimpo.length > 255) {
            return res.status(400).json({ erro: 'Informe um nome válido (até 255 caracteres).' });
        }
        if (telefoneLimpo && telefoneLimpo.length > 16) {
            return res.status(400).json({ erro: 'O telefone deve ter no máximo 16 caracteres.' });
        }

        const result = await pool.query(
            `UPDATE ${table}
             SET nome = $1, telefone = $2
             WHERE id = $3
             RETURNING id, nome, email, telefone`,
            [nomeLimpo, telefoneLimpo, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ erro: 'Usuário não encontrado.' });
        }

        return res.json({
            mensagem: 'Perfil atualizado com sucesso!',
            usuario: { ...result.rows[0], tipo }
        });
    } catch (err) {
        console.error('Erro em PUT /api/me:', err);
        return res.status(500).json({ erro: 'Erro interno ao atualizar perfil.' });
    }
});

app.delete('/api/me', requireAuth, async (req, res) => {
    try {
        const { id, tipo } = req.sessionUser;
        if (tipo === 'visitante') {
            return res.status(403).json({ erro: 'Visitantes não possuem conta para excluir.' });
        }
        const table = resolveAccountTable(tipo);

        await pool.query(`DELETE FROM ${table} WHERE id = $1`, [id]);
        clearSessionCookie(res);

        return res.json({ mensagem: 'Conta excluída com sucesso.' });
    } catch (err) {
        console.error('Erro em DELETE /api/me:', err);
        return res.status(500).json({ erro: 'Erro interno ao excluir conta.' });
    }
});

function isValidImageDataUrl(value) {
    if (typeof value !== 'string') return false;
    return /^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(value);
}

// Lista todos os eventos (com filtro opcional por nome ou descrição)
app.get('/api/eventos', async (req, res) => {
    try {
        const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';

        const result = busca
            ? await pool.query(
                `SELECT e.id, e.nome, e.descricao, e.imagem, e.local, e.data_inicio, e.id_criador,
                        p.nome AS criador_nome
                 FROM evento e
                 JOIN usuario_prof p ON p.id = e.id_criador
                 WHERE e.nome ILIKE $1 OR COALESCE(e.descricao, '') ILIKE $1
                 ORDER BY e.id DESC`,
                [`%${busca}%`]
            )
            : await pool.query(
                `SELECT e.id, e.nome, e.descricao, e.imagem, e.local, e.data_inicio, e.id_criador,
                        p.nome AS criador_nome
                 FROM evento e
                 JOIN usuario_prof p ON p.id = e.id_criador
                 ORDER BY e.id DESC`
            );

        return res.json({ eventos: result.rows });
    } catch (err) {
        console.error('Erro em GET /api/eventos:', err);
        return res.status(500).json({ erro: 'Erro interno ao listar eventos.' });
    }
});

// Lista os eventos associados ao usuário logado (criador no caso de professor)
app.get('/api/eventos/meus', requireAuth, async (req, res) => {
    try {
        const { id, tipo } = req.sessionUser;

        const result = tipo === 'professor'
            ? await pool.query(
                `SELECT e.id, e.nome, e.descricao, e.imagem, e.local, e.data_inicio, e.id_criador,
                        p.nome AS criador_nome
                 FROM evento e
                 JOIN usuario_prof p ON p.id = e.id_criador
                 WHERE e.id_criador = $1
                 ORDER BY e.id DESC`,
                [id]
            )
            : await pool.query(
                `SELECT e.id, e.nome, e.descricao, e.imagem, e.local, e.data_inicio, e.id_criador,
                        p.nome AS criador_nome
                 FROM evento e
                 JOIN evento_aluno ea ON ea.id_evento = e.id
                 JOIN usuario_prof p ON p.id = e.id_criador
                 WHERE ea.id_aluno = $1
                 ORDER BY e.id DESC`,
                [id]
            );

        return res.json({ eventos: result.rows });
    } catch (err) {
        console.error('Erro em GET /api/eventos/meus:', err);
        return res.status(500).json({ erro: 'Erro interno ao listar seus eventos.' });
    }
});

// Cria um novo evento (apenas professores, conforme FK id_criador -> usuario_prof)
app.post('/api/eventos', requireAuth, async (req, res) => {
    try {
        const { id, tipo } = req.sessionUser;
        if (tipo !== 'professor') {
            return res.status(403).json({ erro: 'Apenas contas de professor podem criar eventos.' });
        }

        const { nome, descricao, imagem, local, data_inicio } = req.body || {};
        const nomeLimpo = typeof nome === 'string' ? nome.trim() : '';
        const descricaoLimpa = typeof descricao === 'string' && descricao.trim() ? descricao.trim() : null;
        const localLimpo = typeof local === 'string' && local.trim() ? local.trim() : 'CITAC';
        const dataInicioLimpa = typeof data_inicio === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(data_inicio)
            ? data_inicio
            : new Date().toISOString().slice(0, 10);

        let imagemLimpa = null;
        if (typeof imagem === 'string' && imagem.trim()) {
            if (!isValidImageDataUrl(imagem.trim())) {
                return res.status(400).json({ erro: 'Formato de imagem inválido. Use PNG, JPG, WEBP ou GIF.' });
            }
            imagemLimpa = imagem.trim();
        }

        if (!nomeLimpo || nomeLimpo.length > 255) {
            return res.status(400).json({ erro: 'Informe o nome do evento (até 255 caracteres).' });
        }

        const insertResult = await pool.query(
            `INSERT INTO evento (nome, descricao, imagem, local, data_inicio, id_criador)
             VALUES ($1, $2, $3, $4, $5, $6)
             RETURNING id, nome, descricao, imagem, local, data_inicio, id_criador`,
            [nomeLimpo, descricaoLimpa, imagemLimpa, localLimpo, dataInicioLimpa, id]
        );

        const profResult = await pool.query(
            'SELECT nome FROM usuario_prof WHERE id = $1 LIMIT 1',
            [id]
        );

        const evento = {
            ...insertResult.rows[0],
            criador_nome: profResult.rows[0]?.nome || ''
        };

        return res.status(201).json({
            mensagem: 'Evento criado com sucesso!',
            evento
        });
    } catch (err) {
        console.error('Erro em POST /api/eventos:', err);
        return res.status(500).json({ erro: 'Erro interno ao criar evento.' });
    }
});

// Exclui um evento criado pelo próprio professor
app.delete('/api/eventos/:id', requireAuth, async (req, res) => {
    try {
        const { id: userId, tipo } = req.sessionUser;
        if (tipo !== 'professor') {
            return res.status(403).json({ erro: 'Apenas o professor criador pode excluir o evento.' });
        }

        const eventoId = Number(req.params.id);
        if (!Number.isInteger(eventoId) || eventoId <= 0) {
            return res.status(400).json({ erro: 'ID de evento inválido.' });
        }

        const result = await pool.query(
            'DELETE FROM evento WHERE id = $1 AND id_criador = $2 RETURNING id',
            [eventoId, userId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ erro: 'Evento não encontrado ou sem permissão para excluir.' });
        }

        return res.json({ mensagem: 'Evento excluído com sucesso.' });
    } catch (err) {
        console.error('Erro em DELETE /api/eventos/:id:', err);
        return res.status(500).json({ erro: 'Erro interno ao excluir evento.' });
    }
});

// ==================== ASSOCIAÇÃO PROFESSOR <-> ALUNO ====================

app.get('/api/professor/alunos', requireAuth, async (req, res) => {
    try {
        if (req.sessionUser.tipo !== 'professor') {
            return res.status(403).json({ erro: 'Acesso restrito a professores.' });
        }

        const result = await pool.query(
            `SELECT a.id, a.nome, a.email
             FROM professor_aluno pa
             JOIN usuario_aluno a ON a.id = pa.id_aluno
             WHERE pa.id_professor = $1
             ORDER BY a.nome ASC`,
            [req.sessionUser.id]
        );

        return res.json({ alunos: result.rows });
    } catch (err) {
        console.error('Erro em GET /api/professor/alunos:', err);
        return res.status(500).json({ erro: 'Erro interno ao listar alunos associados.' });
    }
});

app.post('/api/professor/alunos', requireAuth, async (req, res) => {
    try {
        if (req.sessionUser.tipo !== 'professor') {
            return res.status(403).json({ erro: 'Apenas professores podem associar alunos.' });
        }

        const emailLimpo = typeof req.body?.email === 'string'
            ? req.body.email.trim().toLowerCase()
            : '';

        if (!emailLimpo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailLimpo)) {
            return res.status(400).json({ erro: 'Informe um e-mail válido de aluno.' });
        }

        const alunoResult = await pool.query(
            'SELECT id, nome, email FROM usuario_aluno WHERE email = $1 LIMIT 1',
            [emailLimpo]
        );

        if (alunoResult.rows.length === 0) {
            return res.status(404).json({ erro: 'Nenhum aluno encontrado com este e-mail.' });
        }

        const aluno = alunoResult.rows[0];

        const insertResult = await pool.query(
            `INSERT INTO professor_aluno (id_professor, id_aluno)
             VALUES ($1, $2)
             ON CONFLICT (id_professor, id_aluno) DO NOTHING
             RETURNING id`,
            [req.sessionUser.id, aluno.id]
        );

        if (insertResult.rows.length === 0) {
            return res.status(409).json({ erro: 'Este aluno já está associado a você.' });
        }

        return res.status(201).json({
            mensagem: 'Aluno associado com sucesso!',
            aluno
        });
    } catch (err) {
        console.error('Erro em POST /api/professor/alunos:', err);
        return res.status(500).json({ erro: 'Erro interno ao associar aluno.' });
    }
});

app.delete('/api/professor/alunos/:alunoId', requireAuth, async (req, res) => {
    try {
        if (req.sessionUser.tipo !== 'professor') {
            return res.status(403).json({ erro: 'Apenas professores podem remover associações.' });
        }

        const alunoId = Number(req.params.alunoId);
        if (!Number.isInteger(alunoId) || alunoId <= 0) {
            return res.status(400).json({ erro: 'ID de aluno inválido.' });
        }

        await pool.query(
            'DELETE FROM professor_aluno WHERE id_professor = $1 AND id_aluno = $2',
            [req.sessionUser.id, alunoId]
        );

        return res.json({ mensagem: 'Associação removida.' });
    } catch (err) {
        console.error('Erro em DELETE /api/professor/alunos/:alunoId:', err);
        return res.status(500).json({ erro: 'Erro interno ao remover associação.' });
    }
});

app.get('/api/aluno/professores', requireAuth, async (req, res) => {
    try {
        if (req.sessionUser.tipo !== 'aluno') {
            return res.status(403).json({ erro: 'Acesso restrito a alunos.' });
        }

        const result = await pool.query(
            `SELECT p.id, p.nome, p.email
             FROM professor_aluno pa
             JOIN usuario_prof p ON p.id = pa.id_professor
             WHERE pa.id_aluno = $1
             ORDER BY p.nome ASC`,
            [req.sessionUser.id]
        );

        return res.json({ professores: result.rows });
    } catch (err) {
        console.error('Erro em GET /api/aluno/professores:', err);
        return res.status(500).json({ erro: 'Erro interno ao listar professores associados.' });
    }
});

// ==================== PROJETOS ====================

const PROJECT_SELECT_SQL = `
    SELECT pr.id, pr.nome, pr.descricao, pr.imagem, pr.links, pr.tipo_de_projeto,
        COALESCE(
            (SELECT json_agg(json_build_object('id', p.id, 'nome', p.nome, 'email', p.email) ORDER BY p.nome)
             FROM projeto_professor pp
             JOIN usuario_prof p ON p.id = pp.id_professor
             WHERE pp.id_projeto = pr.id),
            '[]'::json
        ) AS professores,
        COALESCE(
            (SELECT json_agg(json_build_object('id', a.id, 'nome', a.nome, 'email', a.email) ORDER BY a.nome)
             FROM projeto_aluno pa
             JOIN usuario_aluno a ON a.id = pa.id_aluno
             WHERE pa.id_projeto = pr.id),
            '[]'::json
        ) AS alunos
    FROM projeto pr
`;

app.get('/api/projetos', async (req, res) => {
    try {
        const busca = typeof req.query.q === 'string' ? req.query.q.trim() : '';

        const result = busca
            ? await pool.query(
                `${PROJECT_SELECT_SQL}
                 WHERE pr.nome ILIKE $1 OR COALESCE(pr.descricao, '') ILIKE $1
                 ORDER BY pr.id DESC`,
                [`%${busca}%`]
            )
            : await pool.query(
                `${PROJECT_SELECT_SQL}
                 ORDER BY pr.id DESC`
            );

        return res.json({ projetos: result.rows });
    } catch (err) {
        console.error('Erro em GET /api/projetos:', err);
        return res.status(500).json({ erro: 'Erro interno ao listar projetos.' });
    }
});

app.get('/api/projetos/meus', requireAuth, async (req, res) => {
    try {
        const { id, tipo } = req.sessionUser;

        const result = tipo === 'professor'
            ? await pool.query(
                `${PROJECT_SELECT_SQL}
                 WHERE EXISTS (
                     SELECT 1 FROM projeto_professor pp
                     WHERE pp.id_projeto = pr.id AND pp.id_professor = $1
                 )
                 ORDER BY pr.id DESC`,
                [id]
            )
            : await pool.query(
                `${PROJECT_SELECT_SQL}
                 WHERE EXISTS (
                     SELECT 1 FROM projeto_aluno pa
                     WHERE pa.id_projeto = pr.id AND pa.id_aluno = $1
                 )
                 ORDER BY pr.id DESC`,
                [id]
            );

        return res.json({ projetos: result.rows });
    } catch (err) {
        console.error('Erro em GET /api/projetos/meus:', err);
        return res.status(500).json({ erro: 'Erro interno ao listar seus projetos.' });
    }
});

app.post('/api/projetos', requireAuth, async (req, res) => {
    const client = await pool.connect();
    try {
        if (req.sessionUser.tipo !== 'professor') {
            return res.status(403).json({ erro: 'Apenas contas de professor podem criar projetos.' });
        }

        const { nome, descricao, imagem, links, tipo_de_projeto, alunoIds } = req.body || {};
        const nomeLimpo = typeof nome === 'string' ? nome.trim() : '';
        const descricaoLimpa = typeof descricao === 'string' && descricao.trim() ? descricao.trim() : null;
        const linksLimpos = typeof links === 'string' && links.trim() ? links.trim() : null;
        const tipoLimpo = typeof tipo_de_projeto === 'string' && tipo_de_projeto.trim()
            ? tipo_de_projeto.trim().slice(0, 128)
            : 'Projeto';

        let imagemLimpa = null;
        if (typeof imagem === 'string' && imagem.trim()) {
            if (!isValidImageDataUrl(imagem.trim())) {
                return res.status(400).json({ erro: 'Formato de imagem inválido. Use PNG, JPG, WEBP ou GIF.' });
            }
            imagemLimpa = imagem.trim();
        }

        if (!nomeLimpo || nomeLimpo.length > 255) {
            return res.status(400).json({ erro: 'Informe o nome do projeto (até 255 caracteres).' });
        }

        const idsAlunos = Array.isArray(alunoIds)
            ? [...new Set(alunoIds.map(Number).filter((n) => Number.isInteger(n) && n > 0))]
            : [];

        await client.query('BEGIN');

        const insertProjeto = await client.query(
            `INSERT INTO projeto (nome, descricao, imagem, links, tipo_de_projeto)
             VALUES ($1, $2, $3, $4, $5)
             RETURNING id`,
            [nomeLimpo, descricaoLimpa, imagemLimpa, linksLimpos, tipoLimpo]
        );

        const projetoId = insertProjeto.rows[0].id;

        await client.query(
            'INSERT INTO projeto_professor (id_projeto, id_professor) VALUES ($1, $2)',
            [projetoId, req.sessionUser.id]
        );

        if (idsAlunos.length > 0) {
            // Garante que apenas alunos associados ao professor sejam vinculados ao projeto
            const allowedResult = await client.query(
                `SELECT id_aluno FROM professor_aluno
                 WHERE id_professor = $1 AND id_aluno = ANY($2::int[])`,
                [req.sessionUser.id, idsAlunos]
            );

            for (const row of allowedResult.rows) {
                await client.query(
                    `INSERT INTO projeto_aluno (id_projeto, id_aluno)
                     VALUES ($1, $2)
                     ON CONFLICT (id_projeto, id_aluno) DO NOTHING`,
                    [projetoId, row.id_aluno]
                );
            }
        }

        await client.query('COMMIT');

        const fullResult = await pool.query(
            `${PROJECT_SELECT_SQL} WHERE pr.id = $1`,
            [projetoId]
        );

        return res.status(201).json({
            mensagem: 'Projeto criado com sucesso!',
            projeto: fullResult.rows[0]
        });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error('Erro em POST /api/projetos:', err);
        return res.status(500).json({ erro: 'Erro interno ao criar projeto.' });
    } finally {
        client.release();
    }
});

app.delete('/api/projetos/:id', requireAuth, async (req, res) => {
    try {
        if (req.sessionUser.tipo !== 'professor') {
            return res.status(403).json({ erro: 'Apenas o professor associado pode excluir o projeto.' });
        }

        const projetoId = Number(req.params.id);
        if (!Number.isInteger(projetoId) || projetoId <= 0) {
            return res.status(400).json({ erro: 'ID de projeto inválido.' });
        }

        const result = await pool.query(
            `DELETE FROM projeto pr
             WHERE pr.id = $1
               AND EXISTS (
                   SELECT 1 FROM projeto_professor pp
                   WHERE pp.id_projeto = pr.id AND pp.id_professor = $2
               )
             RETURNING pr.id`,
            [projetoId, req.sessionUser.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ erro: 'Projeto não encontrado ou sem permissão para excluir.' });
        }

        return res.json({ mensagem: 'Projeto excluído com sucesso.' });
    } catch (err) {
        console.error('Erro em DELETE /api/projetos/:id:', err);
        return res.status(500).json({ erro: 'Erro interno ao excluir projeto.' });
    }
});

// Executa app.listen apenas localmente; na Vercel o app é exportado como Serverless Function
if (require.main === module) {
    initDbOnce()
        .then(() => {
            app.listen(PORT, () => {
                console.log(`Servidor CITAC rodando em http://localhost:${PORT}`);
            });
        })
        .catch((err) => {
            console.error('Falha ao iniciar o servidor:', err);
            process.exit(1);
        });
}

module.exports = app;