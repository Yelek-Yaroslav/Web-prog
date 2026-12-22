document.addEventListener('DOMContentLoaded', () => {
    const tabs = document.querySelectorAll('.auth-tab');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const messageEl = document.getElementById('auth-message');

    if (!loginForm || !registerForm) return;

    function showMessage(text, type = 'error') {
        messageEl.className = `auth-message ${type}`;
        messageEl.textContent = text;
    }

    function clearMessage() {
        messageEl.className = 'auth-message';
        messageEl.textContent = '';
    }

    tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            tabs.forEach((t) => t.classList.remove('active'));
            tab.classList.add('active');
            clearMessage();

            const target = tab.dataset.tab;
            loginForm.classList.toggle('active', target === 'login');
            registerForm.classList.toggle('active', target === 'register');
        });
    });

    loginForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        clearMessage();

        try {
            const data = await Store.api('api/auth.php?action=login', {
                method: 'POST',
                body: JSON.stringify({
                    username: document.getElementById('login-username').value.trim(),
                    password: document.getElementById('login-password').value,
                }),
            });

            showMessage('Вхід успішний. Перенаправлення...', 'success');
            setTimeout(() => {
                window.location.href = data.user.role === 'admin' ? 'admin.html' : 'profile.html';
            }, 350);
        } catch (error) {
            showMessage(error.message, 'error');
        }
    });

    registerForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        clearMessage();

        const password = document.getElementById('reg-password').value;
        const confirm = document.getElementById('reg-confirm').value;
        if (password !== confirm) {
            showMessage('Паролі не збігаються.', 'error');
            return;
        }

        try {
            await Store.api('api/auth.php?action=register', {
                method: 'POST',
                body: JSON.stringify({
                    full_name: document.getElementById('reg-name').value.trim(),
                    login: document.getElementById('reg-login').value.trim(),
                    email: document.getElementById('reg-email').value.trim(),
                    phone: document.getElementById('reg-phone').value.trim(),
                    password,
                    confirm,
                }),
            });

            showMessage('Акаунт створено. Перенаправлення...', 'success');
            setTimeout(() => {
                window.location.href = 'profile.html';
            }, 350);
        } catch (error) {
            showMessage(error.message, 'error');
        }
    });
});
