document.getElementById('loginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const email = document.getElementById('email').value;
    const password = document.getElementById('password').value;
    const errorMsg = document.getElementById('errorMsg');
    const loginBtn = document.getElementById('login-btn');

    errorMsg.innerText = '';
    loginBtn.innerText = 'A processar...';
    loginBtn.disabled = true;

    try {
        const response = await fetch('/api/users/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });
        
        const data = await response.json();
        
        if (response.ok) {
            localStorage.setItem('user', JSON.stringify(data.user));
            const isAdmin = Array.isArray(data.user?.roles) && data.user.roles.includes('admin');
            window.location.href = isAdmin ? '/admin' : '/home';
        } else {
            errorMsg.innerText = data.error || 'Credenciais inválidas.';
        }
    } catch (error) {
        console.error('Erro na requisição:', error);
        errorMsg.innerText = 'Erro de comunicação com o servidor.';
    } finally {
        loginBtn.innerText = 'Entrar';
        loginBtn.disabled = false;
    }
});