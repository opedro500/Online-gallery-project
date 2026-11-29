const ROLE_LABELS = {
    buyer: 'Cliente',
    seller: 'Artista',
    admin: 'Admin'
};

const CATEGORY_LABELS = {
    Paintings: 'Pinturas',
    Photography: 'Fotografia',
    Illustrations: 'Ilustrações',
    Architecture: 'Arquitetura',
    Sculptures: 'Esculturas',
    Drawings: 'Desenhos'
};

const STATUS_LABELS = {
    available: 'Disponível',
    sold: 'Esgotada',
    inactive: 'Inativa'
};

const ORDER_STATUS_LABELS = {
    paid: 'Pago',
    shipped: 'Enviado',
    delivered: 'Entregue',
    cancelled: 'Cancelado'
};

let currentAdmin = null;
let cachedUsers = [];
let cachedArtworks = [];

function formatCurrency(value) {
    return Number(value || 0).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });
}

function openModal(id) {
    document.getElementById(id).classList.add('open');
}

function closeModal(id) {
    document.getElementById(id).classList.remove('open');
}

document.querySelectorAll('[data-close]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.close));
});

document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) backdrop.classList.remove('open');
    });
});

// Navegação entre abas
document.querySelectorAll('.admin-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
        document.querySelectorAll('.admin-tab-btn').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.admin-section').forEach((s) => s.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');

        if (btn.dataset.tab === 'dashboard') loadStats();
        if (btn.dataset.tab === 'users') loadUsers();
        if (btn.dataset.tab === 'artworks') loadArtworks();
        if (btn.dataset.tab === 'orders') loadOrders();
    });
});

// Logout
document.getElementById('adminLogoutBtn').addEventListener('click', async () => {
    try {
        await fetch('/api/users/logout', { method: 'POST' });
    } finally {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login';
    }
});

// Dashboard Stats
async function loadStats() {
    const res = await fetch('/api/users/admin/stats');
    if (!res.ok) return;
    const stats = await res.json();

    const cards = [
        { label: 'Total de Usuários', value: stats.totalUsers },
        { label: 'Clientes', value: stats.totalBuyers },
        { label: 'Artistas', value: stats.totalSellers },
        { label: 'Administradores', value: stats.totalAdmins },
        { label: 'Total de Obras', value: stats.totalArtworks },
        { label: 'Obras Disponíveis', value: stats.availableArtworks },
        { label: 'Obras Esgotadas', value: stats.soldArtworks },
        { label: 'Total de Pedidos', value: stats.totalOrders ?? 0 }
    ];

    const grid = document.getElementById('statsGrid');
    grid.innerHTML = cards
        .map(
            (c) => `
            <div class="stat-card">
                <span class="stat-label">${c.label}</span>
                <span class="stat-value">${c.value}</span>
            </div>
        `
        )
        .join('');
}

document.getElementById('refreshDashboardBtn').addEventListener('click', loadStats);

// Usuários
async function loadUsers() {
    const q = document.getElementById('userSearchInput').value.trim();
    const role = document.getElementById('userRoleFilter').value;
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (role) params.set('role', role);

    const res = await fetch(`/api/users?${params.toString()}`);
    if (!res.ok) return;
    cachedUsers = await res.json();

    const tbody = document.getElementById('usersTableBody');
    tbody.innerHTML = '';

    if (!cachedUsers.length) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">Nenhum usuário encontrado.</td></tr>';
        return;
    }

    cachedUsers.forEach((user) => {
        const tr = document.createElement('tr');
        const avatar = user.avatarUrl || '/assets/images/default-avatar.svg';
        const badgesHtml = (user.roles || [])
            .map((r) => `<span class="role-badge ${r}">${ROLE_LABELS[r] || r}</span>`)
            .join(' ');
        const isSelf = currentAdmin && String(currentAdmin.id) === String(user._id);
        const isActive = user.isActive !== false;

        tr.innerHTML = `
            <td>
                <div class="user-cell">
                    <img class="table-avatar" src="${avatar}" alt="${user.name}">
                    <span>${user.name}${isSelf ? ' (você)' : ''}</span>
                </div>
            </td>
            <td>${user.email}</td>
            <td>${user.district || '—'}</td>
            <td><div class="role-badges">${badgesHtml}</div></td>
            <td><span class="role-badge ${isActive ? 'status-active' : 'status-inactive'}">${isActive ? 'Ativo' : 'Desativado'}</span></td>
            <td>${user.artworksCount || 0}</td>
            <td>
                <div class="table-actions">
                    <button type="button" class="btn-secondary btn-sm view-artworks-btn">Ver Obras</button>
                    <button type="button" class="btn-secondary btn-sm edit-user-btn">Editar</button>
                    ${
                        isSelf
                            ? ''
                            : `<button type="button" class="${isActive ? 'btn-danger' : 'btn-primary'} btn-sm toggle-user-btn">${isActive ? 'Desativar' : 'Reativar'}</button>`
                    }
                </div>
            </td>
        `;

        tr.querySelector('.view-artworks-btn').addEventListener('click', () => openUserArtworksModal(user._id));
        tr.querySelector('.edit-user-btn').addEventListener('click', () => openEditUserModal(user));
        const toggleBtn = tr.querySelector('.toggle-user-btn');
        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => toggleUserActiveById(user));
        }
        tbody.appendChild(tr);
    });
}

document.getElementById('filterUsersBtn').addEventListener('click', loadUsers);

async function openUserArtworksModal(userId) {
    const res = await fetch(`/api/users/${userId}`);
    if (!res.ok) return;
    const data = await res.json();

    document.getElementById('userArtworksModalTitle').textContent = `Obras de ${data.name}`;
    document.getElementById('userArtworksModalInfo').innerHTML = `
        <p><strong>E-mail:</strong> ${data.email} &nbsp;|&nbsp; <strong>Bairro:</strong> ${data.district || 'Não informado'}</p>
        ${data.bio ? `<p style="margin-top:6px;"><strong>Bio:</strong> ${data.bio}</p>` : ''}
    `;

    const grid = document.getElementById('userArtworksModalGrid');
    grid.innerHTML = '';

    const artworks = data.artworks || [];
    if (!artworks.length) {
        grid.innerHTML = '<div class="empty-state" style="grid-column: 1 / -1;">Este usuário ainda não é responsável por nenhuma obra.</div>';
    } else {
        artworks.forEach((art) => {
            const card = document.createElement('div');
            card.className = 'artwork-card';
            const isInactive = art.status === 'inactive';
            card.innerHTML = `
                <img src="${art.imageUrl}" alt="${art.title}">
                <div class="artwork-card-body">
                    <h3>${art.title}</h3>
                    <div class="artwork-meta">
                        <span>${CATEGORY_LABELS[art.category] || art.category}</span>
                        <span class="role-badge">${STATUS_LABELS[art.status] || art.status}</span>
                    </div>
                    <div class="artwork-meta">
                        <span class="artwork-price">${formatCurrency(art.price)}</span>
                        <span>Estoque: <strong>${art.quantity ?? 1}</strong></span>
                    </div>
                    <div class="artwork-actions">
                        <button type="button" class="btn-secondary edit-art-btn">Editar</button>
                        <button type="button" class="${isInactive ? 'btn-primary' : 'btn-danger'} toggle-art-btn">${isInactive ? 'Reativar' : 'Desativar'}</button>
                    </div>
                </div>
            `;
            card.querySelector('.edit-art-btn').addEventListener('click', () => {
                closeModal('userArtworksModal');
                openArtworkModal({ ...art, seller: { _id: data._id, name: data.name } });
            });
            card.querySelector('.toggle-art-btn').addEventListener('click', async () => {
                await toggleArtworkActive(art);
                openUserArtworksModal(userId);
            });
            grid.appendChild(card);
        });
    }

    openModal('userArtworksModal');
}

function syncDistrictRequirement() {
    const roleMode = document.getElementById('editUserRoleMode').value;
    const districtInput = document.getElementById('editUserDistrict');
    const districtLabel = document.getElementById('editUserDistrictLabel');
    const isSeller = roleMode === 'seller';

    districtInput.required = isSeller;
    if (districtLabel) {
        districtLabel.textContent = isSeller ? 'Bairro *' : 'Bairro';
    }
}

document.getElementById('editUserRoleMode').addEventListener('change', syncDistrictRequirement);

function openEditUserModal(user) {
    document.getElementById('editUserId').value = user._id;
    document.getElementById('editUserName').value = user.name || '';
    document.getElementById('editUserEmail').value = user.email || '';
    document.getElementById('editUserDistrict').value = user.district || '';
    document.getElementById('editUserBio').value = user.bio || '';

    const roleSelect = document.getElementById('editUserRoleMode');
    if (user.roles.includes('admin')) {
        roleSelect.value = 'admin';
    } else if (user.roles.includes('seller')) {
        roleSelect.value = 'seller';
    } else {
        roleSelect.value = 'buyer';
    }

    syncDistrictRequirement();
    document.getElementById('editUserMsg').textContent = '';
    openModal('editUserModal');
}

document.getElementById('editUserForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('editUserId').value;
    const roleMode = document.getElementById('editUserRoleMode').value;
    const district = document.getElementById('editUserDistrict').value.trim();
    const roles =
        roleMode === 'admin' ? ['admin'] : roleMode === 'seller' ? ['buyer', 'seller'] : ['buyer'];

    const msg = document.getElementById('editUserMsg');
    msg.className = 'feedback-msg';
    msg.textContent = '';

    if (roleMode === 'seller' && !district) {
        msg.className = 'feedback-msg error';
        msg.textContent = 'O bairro é obrigatório para usuários com papel de Artista.';
        return;
    }

    const res = await fetch(`/api/users/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            name: document.getElementById('editUserName').value.trim(),
            email: document.getElementById('editUserEmail').value.trim(),
            district,
            bio: document.getElementById('editUserBio').value.trim(),
            roles
        })
    });
    const data = await res.json();

    if (res.ok) {
        closeModal('editUserModal');
        await Promise.all([loadUsers(), loadStats()]);
    } else {
        msg.className = 'feedback-msg error';
        msg.textContent = data.error || 'Erro ao atualizar usuário.';
    }
});

async function toggleUserActiveById(user) {
    const isCurrentlyActive = user.isActive !== false;
    const nextState = !isCurrentlyActive;
    const extra = isCurrentlyActive
        ? `\n\nPedidos em andamento vinculados a este usuário serão cancelados${
              user.artworksCount ? ' e suas obras disponíveis ficarão inativas' : ''
          }.`
        : '';

    const confirmed = await window.NatalartPopup.confirm({
        title: isCurrentlyActive ? 'Desativar Usuário' : 'Reativar Usuário',
        message: isCurrentlyActive
            ? `Deseja desativar a conta de "${user.name}"? Ele não poderá mais fazer login.${extra}`
            : `Deseja reativar a conta de "${user.name}"?`,
        confirmText: isCurrentlyActive ? 'Desativar' : 'Reativar',
        cancelText: 'Cancelar',
        danger: isCurrentlyActive
    });
    if (!confirmed) return;

    const res = await fetch(`/api/users/${user._id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: nextState })
    });
    const data = await res.json();
    if (res.ok) {
        await Promise.all([loadUsers(), loadStats(), loadArtworks()]);
    } else {
        await window.NatalartPopup.alert({
            title: 'Erro ao atualizar status',
            message: data.error || 'Não foi possível alterar o status do usuário.',
            type: 'error'
        });
    }
}

// Obras (Artworks)
async function populateSellerOptions(selectedSellerId = '') {
    const res = await fetch('/api/users?role=seller');
    if (!res.ok) return;
    const sellers = await res.json();

    const select = document.getElementById('adminArtworkSeller');
    select.innerHTML = '<option value="">Selecione um artista...</option>';
    sellers.forEach((s) => {
        const option = document.createElement('option');
        option.value = s._id;
        option.textContent = `${s.name} (${s.email})`;
        if (String(s._id) === String(selectedSellerId)) option.selected = true;
        select.appendChild(option);
    });
}

async function loadArtworks() {
    const q = document.getElementById('artworkSearchInput').value.trim();
    const category = document.getElementById('artworkCategoryFilter').value;
    const status = document.getElementById('artworkStatusFilter').value;

    const params = new URLSearchParams({ limit: '100' });
    if (q) params.set('q', q);
    if (category) params.set('category', category);
    if (status) params.set('status', status);

    const res = await fetch(`/api/artworks?${params.toString()}`);
    if (!res.ok) return;
    const data = await res.json();
    cachedArtworks = data.artworks || [];

    const tbody = document.getElementById('artworksTableBody');
    tbody.innerHTML = '';

    if (!cachedArtworks.length) {
        tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;">Nenhuma obra encontrada.</td></tr>';
        return;
    }

    cachedArtworks.forEach((art) => {
        const tr = document.createElement('tr');
        const sellerName = art.seller?.name || 'Desconhecido';
        const qty = art.quantity ?? 1;
        const isInactive = art.status === 'inactive';
        tr.innerHTML = `
            <td><img class="table-thumb" src="${art.imageUrl}" alt="${art.title}"></td>
            <td>${art.title}</td>
            <td>${sellerName}</td>
            <td>${CATEGORY_LABELS[art.category] || art.category}</td>
            <td>${formatCurrency(art.price)}</td>
            <td><strong>${qty}</strong></td>
            <td><span class="role-badge ${isInactive ? 'status-inactive' : ''}">${STATUS_LABELS[art.status] || art.status}</span></td>
            <td>
                <div class="table-actions">
                    <button type="button" class="btn-secondary btn-sm edit-artwork-btn">Editar</button>
                    <button type="button" class="${isInactive ? 'btn-primary' : 'btn-danger'} btn-sm toggle-artwork-btn">${isInactive ? 'Reativar' : 'Desativar'}</button>
                </div>
            </td>
        `;
        tr.querySelector('.edit-artwork-btn').addEventListener('click', () => openArtworkModal(art));
        tr.querySelector('.toggle-artwork-btn').addEventListener('click', () => toggleArtworkActive(art));
        tbody.appendChild(tr);
    });
}

document.getElementById('filterArtworksBtn').addEventListener('click', loadArtworks);
document.getElementById('openNewArtworkBtn').addEventListener('click', () => openArtworkModal(null));

const adminArtworkImage = document.getElementById('adminArtworkImage');
const adminArtworkPreview = document.getElementById('adminArtworkPreview');

adminArtworkImage.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        adminArtworkPreview.src = URL.createObjectURL(file);
        adminArtworkPreview.style.display = 'block';
    }
});

async function openArtworkModal(artwork) {
    document.getElementById('adminArtworkForm').reset();
    document.getElementById('adminArtworkMsg').textContent = '';

    const sellerId = artwork?.seller?._id || artwork?.seller || '';
    await populateSellerOptions(sellerId);

    if (artwork) {
        document.getElementById('artworkModalTitle').textContent = 'Editar Obra';
        document.getElementById('adminArtworkId').value = artwork._id;
        document.getElementById('adminArtworkTitle').value = artwork.title || '';
        document.getElementById('adminArtworkCategory').value = artwork.category || '';
        document.getElementById('adminArtworkPrice').value = artwork.price ?? '';
        document.getElementById('adminArtworkQuantity').value = artwork.quantity ?? 1;
        document.getElementById('adminArtworkStatus').value = artwork.status || 'available';
        document.getElementById('adminArtworkDimensions').value = artwork.dimensions || '';
        document.getElementById('adminArtworkYear').value = artwork.year || '';
        document.getElementById('adminArtworkDescription').value = artwork.description || '';
        if (artwork.imageUrl) {
            adminArtworkPreview.src = artwork.imageUrl;
            adminArtworkPreview.style.display = 'block';
        }
    } else {
        document.getElementById('artworkModalTitle').textContent = 'Nova Obra';
        document.getElementById('adminArtworkId').value = '';
        adminArtworkPreview.src = '';
        adminArtworkPreview.style.display = 'none';
    }

    openModal('artworkModal');
}

document.getElementById('adminArtworkForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const editingId = document.getElementById('adminArtworkId').value;
    const file = adminArtworkImage.files[0];
    const msg = document.getElementById('adminArtworkMsg');
    msg.className = 'feedback-msg';
    msg.textContent = '';

    if (!editingId && !file) {
        msg.className = 'feedback-msg error';
        msg.textContent = 'Selecione uma imagem para criar a obra.';
        return;
    }

    const formData = new FormData();
    formData.append('seller', document.getElementById('adminArtworkSeller').value);
    formData.append('title', document.getElementById('adminArtworkTitle').value.trim());
    formData.append('category', document.getElementById('adminArtworkCategory').value);
    formData.append('price', document.getElementById('adminArtworkPrice').value);
    formData.append('quantity', document.getElementById('adminArtworkQuantity').value);
    formData.append('status', document.getElementById('adminArtworkStatus').value);
    formData.append('dimensions', document.getElementById('adminArtworkDimensions').value.trim());
    const yearVal = document.getElementById('adminArtworkYear').value;
    if (yearVal) formData.append('year', yearVal);
    formData.append('description', document.getElementById('adminArtworkDescription').value.trim());
    if (file) formData.append('image', file);

    const url = editingId ? `/api/artworks/${editingId}` : '/api/artworks';
    const method = editingId ? 'PUT' : 'POST';

    const res = await fetch(url, { method, body: formData });
    const data = await res.json();

    if (res.ok) {
        closeModal('artworkModal');
        await Promise.all([loadArtworks(), loadStats(), loadUsers()]);
    } else {
        msg.className = 'feedback-msg error';
        msg.textContent = data.error || 'Erro ao salvar obra.';
    }
});

async function toggleArtworkActive(art) {
    const isInactive = art.status === 'inactive';
    const nextStatus = isInactive ? 'available' : 'inactive';

    const confirmed = await window.NatalartPopup.confirm({
        title: isInactive ? 'Reativar Obra' : 'Desativar Obra',
        message: isInactive
            ? `Deseja reativar a obra "${art.title}" na galeria?`
            : `Deseja desativar a obra "${art.title}"? Ela sairá da vitrine, mas o histórico de pedidos será mantido.`,
        confirmText: isInactive ? 'Reativar' : 'Desativar',
        cancelText: 'Cancelar',
        danger: !isInactive
    });
    if (!confirmed) return;

    const res = await fetch(`/api/artworks/${art._id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
    });
    const data = await res.json();
    if (res.ok) {
        await Promise.all([loadArtworks(), loadStats(), loadUsers()]);
    } else {
        await window.NatalartPopup.alert({
            title: 'Erro ao atualizar obra',
            message: data.error || 'Não foi possível alterar o status da obra.',
            type: 'error'
        });
    }
}

// Pedidos (listagem e cancelamento)
function formatDate(iso) {
    return new Date(iso).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
    });
}

async function loadOrders() {
    const q = document.getElementById('orderSearchInput').value.trim();
    const status = document.getElementById('orderStatusFilter').value;
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (status) params.set('status', status);

    const res = await fetch(`/api/orders?${params.toString()}`);
    if (!res.ok) return;
    const orders = await res.json();

    const tbody = document.getElementById('ordersTableBody');
    tbody.innerHTML = '';

    if (!orders.length) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;">Nenhum pedido encontrado.</td></tr>';
        return;
    }

    orders.forEach((order) => {
        const tr = document.createElement('tr');
        const shortId = `#${String(order._id).slice(-6).toUpperCase()}`;
        const buyerName = order.buyer?.name || 'Usuário removido';
        const buyerEmail = order.buyer?.email || '';
        const totalUnits = (order.items || []).reduce((sum, i) => sum + (i.quantity || 1), 0);
        const addr = order.shippingAddress
            ? `${order.shippingAddress.street || ''}, ${order.shippingAddress.neighborhood || ''}`
            : '—';
        const canCancel = ['paid', 'shipped'].includes(order.status);

        tr.innerHTML = `
            <td>
                <strong>${shortId}</strong>
                <div style="font-size:0.8rem;color:#555;">${formatDate(order.createdAt)}</div>
            </td>
            <td>
                <div>${buyerName}</div>
                <div style="font-size:0.8rem;color:#555;">${buyerEmail}</div>
            </td>
            <td>
                <button type="button" class="btn-secondary btn-sm view-order-items-btn">
                    Visualizar (${totalUnits})
                </button>
            </td>
            <td style="font-size:0.85rem;">${addr}</td>
            <td><strong>${formatCurrency(order.totalPrice)}</strong></td>
            <td><span class="role-badge status-${order.status}">${ORDER_STATUS_LABELS[order.status] || order.status}</span></td>
            <td>
                <div class="table-actions">
                    ${canCancel ? '<button type="button" class="btn-danger btn-sm cancel-order-btn">Cancelar</button>' : '<span style="color:#777;font-size:0.82rem;">—</span>'}
                </div>
            </td>
        `;

        tr.querySelector('.view-order-items-btn').addEventListener('click', () => openOrderDetailsModal(order));

        const cancelBtn = tr.querySelector('.cancel-order-btn');
        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => cancelOrderAsAdmin(order));
        }
        tbody.appendChild(tr);
    });
}

function openOrderDetailsModal(order) {
    const shortId = `#${String(order._id).slice(-6).toUpperCase()}`;
    const buyerName = order.buyer?.name || 'Usuário removido';
    const buyerEmail = order.buyer?.email || '—';
    const addr = order.shippingAddress || {};

    document.getElementById('orderDetailsModalTitle').textContent = `Detalhes do Pedido ${shortId}`;
    document.getElementById('orderDetailsModalInfo').innerHTML = `
        <div style="display:flex; flex-direction:column; gap:6px; font-size:0.92rem;">
            <p><strong>Comprador:</strong> ${buyerName} (${buyerEmail})</p>
            <p><strong>Data:</strong> ${formatDate(order.createdAt)} &nbsp;|&nbsp; <strong>Status:</strong> <span class="role-badge status-${order.status}">${ORDER_STATUS_LABELS[order.status] || order.status}</span></p>
            <p><strong>Entrega:</strong> ${addr.street || ''}, ${addr.neighborhood || ''} ${addr.city ? `— ${addr.city}` : ''}</p>
            ${addr.notes ? `<p><strong>Observações:</strong> ${addr.notes}</p>` : ''}
            <p><strong>Total do Pedido:</strong> ${formatCurrency(order.totalPrice)}</p>
        </div>
    `;

    const grid = document.getElementById('orderDetailsModalItems');
    grid.innerHTML = '';

    const items = order.items || [];
    if (!items.length) {
        grid.innerHTML = '<div class="empty-state" style="grid-column: 1 / -1;">Nenhum item neste pedido.</div>';
    } else {
        items.forEach((item) => {
            const qty = item.quantity || 1;
            const subtotal = Number(item.price || 0) * qty;
            const sellerName = item.seller?.name || 'Artista removido';
            const sellerEmail = item.seller?.email || '';

            const card = document.createElement('div');
            card.className = 'artwork-card';
            card.innerHTML = `
                <img src="${item.imageUrl}" alt="${item.title}">
                <div class="artwork-card-body">
                    <h3>${item.title}</h3>
                    <p style="font-size:0.85rem; color:#444;">
                        <strong>Artista:</strong> ${sellerName}
                        ${sellerEmail ? `<br><span style="color:#666;">${sellerEmail}</span>` : ''}
                    </p>
                    <div class="artwork-meta">
                        <span>Qtd.: <strong>${qty}x</strong></span>
                        <span>Unit.: ${formatCurrency(item.price)}</span>
                    </div>
                    <p class="artwork-price">Subtotal: ${formatCurrency(subtotal)}</p>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    openModal('orderDetailsModal');
}

document.getElementById('filterOrdersBtn').addEventListener('click', loadOrders);

async function cancelOrderAsAdmin(order) {
    const shortId = `#${String(order._id).slice(-6).toUpperCase()}`;
    const confirmed = await window.NatalartPopup.confirm({
        title: 'Cancelar Pedido',
        message: `Deseja realmente cancelar o pedido ${shortId}? O estoque das obras incluídas será devolvido automaticamente.`,
        confirmText: 'Cancelar pedido',
        cancelText: 'Voltar',
        danger: true
    });
    if (!confirmed) return;

    const res = await fetch(`/api/orders/${order._id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cancelled' })
    });
    const data = await res.json();

    if (res.ok) {
        await Promise.all([loadOrders(), loadStats(), loadArtworks()]);
    } else {
        await window.NatalartPopup.alert({
            title: 'Erro ao cancelar',
            message: data.error || 'Não foi possível cancelar o pedido.',
            type: 'error'
        });
    }
}

// Inicialização
async function initAdmin() {
    const res = await fetch('/api/users/me');
    if (!res.ok) {
        window.location.href = '/login';
        return;
    }
    const { user } = await res.json();
    if (!Array.isArray(user.roles) || !user.roles.includes('admin')) {
        window.location.href = '/home';
        return;
    }
    currentAdmin = user;
    document.getElementById('adminName').textContent = user.name;
    await loadStats();
}

document.addEventListener('DOMContentLoaded', initAdmin);
