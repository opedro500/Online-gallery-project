document.getElementById('registerForm').addEventListener('submit', async (e) => {
    e.preventDefault();

    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const errorMsg = document.getElementById('errorMsg');
    const successMsg = document.getElementById('successMsg');
    const registerBtn = document.getElementById('register-btn');

    errorMsg.innerText = '';
    successMsg.innerText = '';
    registerBtn.innerText = 'Criando conta...';
    registerBtn.disabled = true;

    try {
        const response = await fetch('/api/users/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name, email, password })
        });

        const data = await response.json();

        if (response.ok) {
            successMsg.innerText = 'Conta criada com sucesso! Redirecionando para o login...';
            setTimeout(() => {
                window.location.href = '/login';
            }, 1200);
        } else {
            errorMsg.innerText = data.error || 'Não foi possível criar a conta.';
        }
    } catch (error) {
        console.error('Erro na requisição:', error);
        errorMsg.innerText = 'Erro de comunicação com o servidor.';
    } finally {
        registerBtn.innerText = 'Criar conta';
        registerBtn.disabled = false;
    }
});
