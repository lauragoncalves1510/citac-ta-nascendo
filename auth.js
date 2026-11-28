document.addEventListener('DOMContentLoaded', () => {
    const form = document.querySelector('form[data-auth-mode]');
    if (!form) return;

    const mode = form.getAttribute('data-auth-mode');
    const roleButtons = form.querySelectorAll('.role-option');
    const accountTypeInput = document.getElementById('account-type');
    const feedback = document.getElementById('auth-feedback');
    const submitBtn = form.querySelector('.btn-submit');
    const credGroups = form.querySelectorAll('.auth-cred-group');
    const visitorHint = document.getElementById('visitor-hint');

    function showFeedback(message, type) {
        feedback.textContent = message;
        feedback.className = `auth-feedback ${type}`;
    }

    function clearFeedback() {
        feedback.textContent = '';
        feedback.className = 'auth-feedback';
    }

    function updateRoleUI(role) {
        const isVisitor = mode === 'login' && role === 'visitante';
        credGroups.forEach((group) => {
            group.style.display = isVisitor ? 'none' : '';
            group.querySelectorAll('input').forEach((input) => {
                input.required = !isVisitor;
            });
        });

        if (visitorHint) {
            visitorHint.style.display = isVisitor ? 'block' : 'none';
        }

        if (mode === 'login') {
            submitBtn.textContent = isVisitor ? 'Entrar como Visitante' : 'Entrar';
        }
    }

    roleButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            roleButtons.forEach((other) => {
                other.classList.remove('active');
                other.setAttribute('aria-pressed', 'false');
            });
            btn.classList.add('active');
            btn.setAttribute('aria-pressed', 'true');
            const selectedRole = btn.getAttribute('data-role');
            accountTypeInput.value = selectedRole;
            updateRoleUI(selectedRole);
            clearFeedback();
        });
    });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        clearFeedback();

        const selectedRole = accountTypeInput.value;
        const isVisitor = mode === 'login' && selectedRole === 'visitante';

        if (isVisitor) {
            const originalLabel = submitBtn.textContent;
            submitBtn.disabled = true;
            submitBtn.textContent = 'Entrando...';
            try {
                await fetch('/api/visitante', { method: 'POST' });
            } catch {
                // Prossegue mesmo se offline para modo visitante somente leitura
            } finally {
                window.location.href = 'painel.html?visitante=1';
                submitBtn.disabled = false;
                submitBtn.textContent = originalLabel;
            }
            return;
        }

        const formData = new FormData(form);
        const payload = Object.fromEntries(formData.entries());

        if (mode === 'cadastro' && payload.senha !== payload.confirmarSenha) {
            showFeedback('As senhas não coincidem.', 'error');
            return;
        }

        const originalLabel = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = mode === 'cadastro' ? 'Cadastrando...' : 'Entrando...';

        try {
            const endpoint = mode === 'cadastro' ? '/api/cadastro' : '/api/login';
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                showFeedback(data.erro || 'Não foi possível concluir a solicitação.', 'error');
                return;
            }

            showFeedback(data.mensagem || 'Sucesso! Redirecionando...', 'success');
            setTimeout(() => {
                window.location.href = 'painel.html';
            }, 500);
        } catch {
            showFeedback('Erro de conexão com o servidor. Verifique se o servidor está rodando.', 'error');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = originalLabel;
        }
    });
});
