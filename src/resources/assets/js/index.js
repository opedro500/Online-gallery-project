const CART_STORAGE_KEY = 'natalart_cart';

window.NatalartCart = {
    getCart() {
        try {
            const raw = localStorage.getItem(CART_STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    },
    saveCart(items) {
        localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
        this.updateCartBadge();
    },
    hasInCart(artworkId) {
        return this.getCart().some((item) => String(item.id) === String(artworkId));
    },
    addToCart(artwork) {
        const items = this.getCart();
        const qtyToAdd = Math.max(parseInt(artwork.quantity, 10) || 1, 1);
        const maxQty = Math.max(parseInt(artwork.maxQuantity, 10) || qtyToAdd, 1);
        const existing = items.find((item) => String(item.id) === String(artwork.id));

        if (existing) {
            existing.maxQuantity = maxQty;
            existing.quantity = Math.min((existing.quantity || 1) + qtyToAdd, maxQty);
            this.saveCart(items);
            return true;
        }

        items.push({
            id: artwork.id,
            title: artwork.title,
            price: Number(artwork.price),
            quantity: Math.min(qtyToAdd, maxQty),
            maxQuantity: maxQty,
            imageUrl: artwork.imageUrl,
            sellerName: artwork.sellerName || 'Artista',
            category: artwork.category || ''
        });
        this.saveCart(items);
        return true;
    },
    updateQuantity(artworkId, newQty) {
        const items = this.getCart();
        const item = items.find((i) => String(i.id) === String(artworkId));
        if (!item) return;
        const maxQty = item.maxQuantity || 1;
        item.quantity = Math.min(Math.max(parseInt(newQty, 10) || 1, 1), maxQty);
        this.saveCart(items);
    },
    removeFromCart(artworkId) {
        const items = this.getCart().filter((item) => String(item.id) !== String(artworkId));
        this.saveCart(items);
    },
    clearCart() {
        this.saveCart([]);
    },
    updateCartBadge() {
        const badge = document.getElementById('cart-count-badge');
        if (!badge) return;
        const count = this.getCart().reduce((sum, item) => sum + (item.quantity || 1), 0);
        badge.textContent = String(count);
        badge.style.display = count > 0 ? 'inline-flex' : 'none';
    }
};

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
    const sellerNavLink = document.getElementById('seller-nav-link');
    const adminNavLink = document.getElementById('admin-nav-link');
    const searchForm = document.getElementById('header-search-form');
    const searchInput = document.getElementById('header-search-input');

    window.NatalartCart.updateCartBadge();

    if (searchForm && searchInput) {
        const currentQuery = new URLSearchParams(window.location.search).get('q');
        if (currentQuery) searchInput.value = currentQuery;

        searchForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const q = searchInput.value.trim();
            if (typeof window.onNatalartSearch === 'function') {
                window.onNatalartSearch(q);
                const gallery = document.getElementById('gallery-section');
                if (gallery) gallery.scrollIntoView({ behavior: 'smooth' });
            } else {
                const target = q ? `/home?q=${encodeURIComponent(q)}#gallery-section` : '/home#gallery-section';
                window.location.href = target;
            }
        });
    }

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

        if (Array.isArray(user?.roles)) {
            if (sellerNavLink && user.roles.includes('seller')) {
                sellerNavLink.style.display = 'flex';
            }
            if (adminNavLink && user.roles.includes('admin')) {
                adminNavLink.style.display = 'flex';
            }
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
