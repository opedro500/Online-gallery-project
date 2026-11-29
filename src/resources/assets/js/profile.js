const ROLE_LABELS = {
    buyer: 'Cliente',
    seller: 'Artista',
    admin: 'Admin'
};

function renderUserProfile(user) {
    document.getElementById('profileName').textContent = user.name || '';
    document.getElementById('profileEmail').textContent = user.email || '';
    document.getElementById('name').value = user.name || '';
    document.getElementById('district').value = user.district || '';
    document.getElementById('bio').value = user.bio || '';

    const artistDistrict = document.getElementById('artistDistrict');
    const artistBio = document.getElementById('artistBio');
    if (artistDistrict && !artistDistrict.value) artistDistrict.value = user.district || '';
    if (artistBio && !artistBio.value) artistBio.value = user.bio || '';

    document.getElementById('avatarPreview').src = user.avatarUrl || '/assets/images/default-avatar.svg';

    const badgesContainer = document.getElementById('roleBadges');
    badgesContainer.innerHTML = '';
    const visibleRoles = (user.roles || []).filter((role) => role === 'seller');
    visibleRoles.forEach((role) => {
        const badge = document.createElement('span');
        badge.className = `role-badge ${role}`;
        badge.textContent = ROLE_LABELS[role] || role;
        badgesContainer.appendChild(badge);
    });

    const isArtist = Array.isArray(user.roles) && (user.roles.includes('seller') || user.roles.includes('admin'));
    document.getElementById('becomeArtistCard').style.display = isArtist ? 'none' : 'flex';
    document.getElementById('alreadyArtistCard').style.display = isArtist ? 'flex' : 'none';
    document.getElementById('go-seller-btn').style.display = isArtist ? 'inline-flex' : 'none';
}

const ORDER_STATUS_LABELS = {
    pending: 'Pendente',
    paid: 'Pago',
    shipped: 'Enviado',
    delivered: 'Entregue',
    cancelled: 'Cancelado'
};

function formatCurrency(value) {
    return Number(value || 0).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });
}

function formatDate(iso) {
    return new Date(iso).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

async function loadPurchases() {
    const container = document.getElementById('purchasesList');
    if (!container) return;

    const res = await fetch('/api/orders/purchases');
    if (!res.ok) return;
    const orders = await res.json();

    if (!orders.length) {
        container.innerHTML = '<div class="empty-state">Você ainda não realizou nenhuma compra.</div>';
        return;
    }

    container.innerHTML = orders
        .map(
            (order) => `
            <article class="order-card">
                <div class="order-card-header">
                    <span><strong>Pedido #${order._id.slice(-6).toUpperCase()}</strong> • ${formatDate(order.createdAt)}</span>
                    <span class="role-badge seller">${ORDER_STATUS_LABELS[order.status] || order.status}</span>
                </div>
                <div class="order-items-row">
                    ${order.items
                        .map(
                            (item) => `
                            <div class="order-item-mini">
                                <img src="${item.imageUrl}" alt="${item.title}">
                                <div>
                                    <strong>${item.title} (${item.quantity || 1}x)</strong>
                                    <p style="font-size: 0.85rem; color: #555;">
                                        Artista: ${item.seller?.name || 'Natalart'} • ${formatCurrency(item.price)}
                                    </p>
                                </div>
                            </div>
                        `
                        )
                        .join('')}
                </div>
                <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; font-size:0.9rem;">
                    <span>Entrega: ${order.shippingAddress?.street || ''}, ${order.shippingAddress?.neighborhood || ''} (${order.shippingAddress?.city || ''})</span>
                    <strong>Total: ${formatCurrency(order.totalPrice)}</strong>
                </div>
            </article>
        `
        )
        .join('');
}

async function loadSales() {
    const section = document.getElementById('sales-section');
    const container = document.getElementById('salesList');
    if (!section || !container) return;

    section.style.display = 'flex';
    const res = await fetch('/api/orders/sales');
    if (!res.ok) return;
    const sales = await res.json();

    if (!sales.length) {
        container.innerHTML = '<div class="empty-state">Você ainda não realizou nenhuma venda.</div>';
        return;
    }

    container.innerHTML = sales
        .map(
            (sale) => `
            <article class="order-card">
                <div class="order-card-header">
                    <span><strong>Venda #${sale._id.slice(-6).toUpperCase()}</strong> • ${formatDate(sale.createdAt)} • Comprador: ${sale.buyer?.name || 'Cliente'}</span>
                    <span class="role-badge seller">${ORDER_STATUS_LABELS[sale.status] || sale.status}</span>
                </div>
                <div class="order-items-row">
                    ${sale.items
                        .map(
                            (item) => `
                            <div class="order-item-mini">
                                <img src="${item.imageUrl}" alt="${item.title}">
                                <div>
                                    <strong>${item.title} (${item.quantity || 1}x)</strong>
                                    <p style="font-size: 0.85rem; color: #555;">${formatCurrency(item.price)}</p>
                                </div>
                            </div>
                        `
                        )
                        .join('')}
                </div>
                <div style="display:flex; justify-content:space-between; flex-wrap:wrap; gap:8px; font-size:0.9rem;">
                    <span>Entregar em: ${sale.shippingAddress?.street || ''}, ${sale.shippingAddress?.neighborhood || ''}</span>
                    <strong>Seu total: ${formatCurrency(sale.sellerTotal)}</strong>
                </div>
            </article>
        `
        )
        .join('');
}

async function loadProfile() {
    const response = await fetch('/api/users/me');
    if (!response.ok) {
        window.location.href = '/login';
        return;
    }
    const { user } = await response.json();
    renderUserProfile(user);
    await loadPurchases();
    if (Array.isArray(user.roles) && user.roles.includes('seller')) {
        await loadSales();
    }
}

document.getElementById('avatar').addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        document.getElementById('avatarPreview').src = URL.createObjectURL(file);
    }
});

document.getElementById('profileForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('profileMsg');
    const btn = document.getElementById('saveProfileBtn');
    msg.className = 'feedback-msg';
    msg.textContent = '';
    btn.disabled = true;

    try {
        const formData = new FormData();
        formData.append('name', document.getElementById('name').value.trim());
        formData.append('district', document.getElementById('district').value.trim());
        formData.append('bio', document.getElementById('bio').value.trim());

        const avatarFile = document.getElementById('avatar').files[0];
        if (avatarFile) {
            formData.append('avatar', avatarFile);
        }

        const response = await fetch('/api/users/me', {
            method: 'PATCH',
            body: formData
        });
        const data = await response.json();

        if (response.ok) {
            msg.className = 'feedback-msg success';
            msg.textContent = data.message || 'Perfil atualizado!';
            localStorage.setItem('user', JSON.stringify(data.user));
            renderUserProfile(data.user);
        } else {
            msg.className = 'feedback-msg error';
            msg.textContent = data.error || 'Erro ao atualizar perfil.';
        }
    } catch {
        msg.className = 'feedback-msg error';
        msg.textContent = 'Erro de comunicação com o servidor.';
    } finally {
        btn.disabled = false;
    }
});

document.getElementById('becomeArtistForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msg = document.getElementById('artistMsg');
    const btn = document.getElementById('becomeArtistBtn');
    msg.className = 'feedback-msg';
    msg.textContent = '';
    btn.disabled = true;

    try {
        const response = await fetch('/api/users/me/become-artist', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                district: document.getElementById('artistDistrict').value.trim(),
                bio: document.getElementById('artistBio').value.trim()
            })
        });
        const data = await response.json();

        if (response.ok) {
            msg.className = 'feedback-msg success';
            msg.textContent = data.message;
            localStorage.setItem('user', JSON.stringify(data.user));
            renderUserProfile(data.user);

            const sellerNavLink = document.getElementById('seller-nav-link');
            if (sellerNavLink) sellerNavLink.style.display = 'flex';
        } else {
            msg.className = 'feedback-msg error';
            msg.textContent = data.error || 'Não foi possível ativar o perfil de artista.';
        }
    } catch {
        msg.className = 'feedback-msg error';
        msg.textContent = 'Erro de comunicação com o servidor.';
    } finally {
        btn.disabled = false;
    }
});

document.addEventListener('DOMContentLoaded', loadProfile);
