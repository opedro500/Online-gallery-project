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
    sold: 'Vendida',
    inactive: 'Inativa'
};

function formatPrice(value) {
    return Number(value || 0).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });
}

async function loadArtworkDetails() {
    const container = document.getElementById('artworkDetailContainer');
    const id = new URLSearchParams(window.location.search).get('id');

    if (!id) {
        container.innerHTML = '<div class="empty-state" style="grid-column: 1 / -1;">Obra não especificada.</div>';
        return;
    }

    const [artRes, meRes] = await Promise.all([
        fetch(`/api/artworks/${id}`),
        fetch('/api/users/me')
    ]);

    if (!artRes.ok) {
        container.innerHTML = '<div class="empty-state" style="grid-column: 1 / -1;">Obra não encontrada.</div>';
        return;
    }

    const art = await artRes.json();
    const meData = meRes.ok ? await meRes.json() : null;
    const currentUser = meData?.user || null;

    document.title = `Natalart - ${art.title}`;
    document.getElementById('artworkTitleHeading').textContent = art.title;

    const seller = art.seller || {};
    const sellerAvatar = seller.avatarUrl || '/assets/images/default-avatar.svg';
    const isOwnArtwork = currentUser && String(currentUser.id) === String(seller._id);
    const inCart = window.NatalartCart.hasInCart(art._id);

    let actionHtml = '';
    if (art.status !== 'available') {
        actionHtml = `<button type="button" class="btn-secondary" disabled>Obra ${STATUS_LABELS[art.status] || art.status}</button>`;
    } else if (isOwnArtwork) {
        actionHtml = `<a href="/seller" class="btn-secondary">Esta obra é sua — Gerenciar em Minhas Obras</a>`;
    } else if (inCart) {
        actionHtml = `<a href="/cart" class="btn-primary"><i class="fa-solid fa-check"></i> Já no Carrinho — Ir para o Carrinho</a>`;
    } else {
        actionHtml = `<button type="button" id="addToCartBtn" class="btn-primary"><i class="fa-solid fa-cart-plus"></i> Adicionar ao Carrinho</button>`;
    }

    container.innerHTML = `
        <div class="artwork-detail-image-box">
            <img src="${art.imageUrl}" alt="${art.title}">
        </div>

        <div class="artwork-detail-info">
            <div class="artwork-specs">
                <span class="role-badge">${CATEGORY_LABELS[art.category] || art.category}</span>
                <span class="role-badge ${art.status === 'available' ? 'seller' : ''}">${STATUS_LABELS[art.status] || art.status}</span>
                ${art.dimensions ? `<span class="role-badge">${art.dimensions}</span>` : ''}
                ${art.year ? `<span class="role-badge">${art.year}</span>` : ''}
            </div>

            <div class="artwork-detail-price">${formatPrice(art.price)}</div>

            <p style="line-height: 1.6;">${art.description}</p>

            <div class="artist-mini-card">
                <img src="${sellerAvatar}" alt="${seller.name || 'Artista'}">
                <div>
                    <strong>${seller.name || 'Artista Natalart'}</strong>
                    <p style="font-size: 0.85rem; color: #555;">${seller.district || 'Natal - RN'}</p>
                    ${seller.bio ? `<p style="font-size: 0.85rem; margin-top: 4px;">${seller.bio}</p>` : ''}
                </div>
            </div>

            <div class="btn-group" id="detailActions">
                ${actionHtml}
            </div>
            <p id="detailFeedback" class="feedback-msg"></p>
        </div>
    `;

    const addBtn = document.getElementById('addToCartBtn');
    if (addBtn) {
        addBtn.addEventListener('click', () => {
            window.NatalartCart.addToCart({
                id: art._id,
                title: art.title,
                price: art.price,
                imageUrl: art.imageUrl,
                sellerName: seller.name || 'Artista Natalart',
                category: art.category
            });

            document.getElementById('detailActions').innerHTML =
                '<a href="/cart" class="btn-primary"><i class="fa-solid fa-check"></i> Adicionada! Ir para o Carrinho</a>';
            const fb = document.getElementById('detailFeedback');
            fb.className = 'feedback-msg success';
            fb.textContent = 'Obra adicionada ao seu carrinho.';
        });
    }
}

document.addEventListener('DOMContentLoaded', loadArtworkDetails);
