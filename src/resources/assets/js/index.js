if (typeof Swiper !== 'undefined' && document.querySelector('.mySwiper')) {
    new Swiper('.mySwiper', {
        loop: true,
        grabCursor: true,
        autoplay: {
            delay: 7000,
        },
        navigation: {
            nextEl: '.swiper-button-next',
            prevEl: '.swiper-button-prev',
        }
    });
}

async function loadComponent(elementId, path) {
    const container = document.getElementById(elementId);
    if (!container) return;

    try {
        const response = await fetch(path);
        if (response.ok) {
            const html = await response.text();
            container.innerHTML = html;
        }
    } catch (error) {
        console.error(`Erro ao carregar o componente ${path}:`, error);
    }
}

async function initAuthHeader() {
    const logoutLink = document.getElementById('logout-link');
    const userGreeting = document.getElementById('user-greeting');
    const adminNavLink = document.getElementById('admin-nav-link');

    if (logoutLink) {
        logoutLink.addEventListener('click', async (e) => {
            e.preventDefault();
            try {
                await fetch('/api/users/logout', { method: 'POST' });
            } finally {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = '/login';
            }
        });
    }

    try {
        const response = await fetch('/api/users/me');
        if (!response.ok) return;

        const { user } = await response.json();
        localStorage.setItem('user', JSON.stringify(user));

        if (userGreeting && user?.name) {
            const firstName = user.name.split(' ')[0];
            userGreeting.textContent = `Olá, ${firstName}`;
        }

        if (adminNavLink && Array.isArray(user?.roles) && user.roles.includes('admin')) {
            adminNavLink.style.display = 'block';
        }
    } catch (error) {
        console.error('Erro ao verificar usuário autenticado:', error);
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    await loadComponent('header-container', '/components/header.html');
    await initAuthHeader();
    await loadComponent('footer-container', '/components/footer.html');
});
