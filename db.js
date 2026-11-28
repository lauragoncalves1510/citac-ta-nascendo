require('dotenv').config();
const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
    throw new Error('DATABASE_URL não definida no arquivo .env');
}

const pool = new Pool({
    connectionString,
    ssl: connectionString.includes('sslmode=require')
        ? { rejectUnauthorized: false }
        : false
});

/**
 * Garante que as colunas adicionais (senha_hash e imagem) existam
 * caso o banco tenha sido criado antes das atualizações.
 */
async function ensureAuthColumns() {
    await pool.query(
        'ALTER TABLE usuario_aluno ADD COLUMN IF NOT EXISTS senha_hash varchar(255)'
    );
    await pool.query(
        'ALTER TABLE usuario_prof ADD COLUMN IF NOT EXISTS senha_hash varchar(255)'
    );
    await pool.query(
        'ALTER TABLE evento ADD COLUMN IF NOT EXISTS imagem text'
    );
    await pool.query(
        'ALTER TABLE projeto ADD COLUMN IF NOT EXISTS imagem text'
    );
    await pool.query(
        'ALTER TABLE projeto ADD COLUMN IF NOT EXISTS links text'
    );
    await pool.query(
        `CREATE TABLE IF NOT EXISTS professor_aluno (
            id integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY,
            id_professor integer NOT NULL,
            id_aluno integer NOT NULL,
            FOREIGN KEY (id_professor) REFERENCES usuario_prof (id) ON DELETE CASCADE,
            FOREIGN KEY (id_aluno) REFERENCES usuario_aluno (id) ON DELETE CASCADE,
            UNIQUE (id_professor, id_aluno)
        )`
    );
}

module.exports = { pool, ensureAuthColumns };
