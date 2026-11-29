const CATEGORY_LABELS = {
    Paintings: 'Pinturas',
    Photography: 'Fotografia',
    Illustrations: 'Ilustrações',
    Architecture: 'Arquitetura',
    Sculptures: 'Esculturas',
    Drawings: 'Desenhos'
};

const galleryBox = document.getElementById('gallery-section-arts-box');
const showMoreContainer = document.getElementById('show-more');
const showMoreBtn = document.getElementById('showMoreBtn');

let currentPage = 1;
let totalPages = 1;
let selectedCategory = '';
let searchQuery = new URLSearchParams(window.location.search).get('q') || '';
const PAGE_LIMIT = 8;

function formatPrice(value) {
    return Number(value || 0).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });
}

function createArtworkCard(art) {
    const container = document.createElement('div');
    container.className = 'art-preview-container';

    const sellerName = art.seller?.name || 'Artista Natalart';
    const sellerDistrict = art.seller?.district || 'Natal - RN';
    const sellerAvatar = art.seller?.avatarUrl || '/assets/images/default-avatar.svg';

    container.innerHTML = `
        <a href="/artwork?id=${art._id}">
            <div class="art-image art-preview-box insert-image">
                <img src="${art.imageUrl}" alt="${art.title}">
            </div>

            <div class="art-card-title-row art-preview-box">
                <span class="art-card-title" title="${art.title}">${art.title}</span>
                <span class="art-card-price">${formatPrice(art.price)}</span>
            </div>

            <div class="artist-profile-preview art-preview-box">
                <div class="artist-avatar insert-image">
                    <img src="${sellerAvatar}" alt="${sellerName}">
                </div>

                <div class="artist-infos-box">
                    <div class="artist-name">${sellerName}</div>
                    <div class="artist-district">${sellerDistrict}</div>
                    <div class="artist-avaliation" style="font-size: 0.85rem;">${CATEGORY_LABELS[art.category] || art.category}</div>
                </div>
            </div>
        </a>
    `;

    return container;
}

async function fetchGallery({ append = false } = {}) {
    const params = new URLSearchParams({
        status: 'available',
        page: String(currentPage),
        limit: String(PAGE_LIMIT)
    });
    if (selectedCategory) params.set('category', selectedCategory);
    if (searchQuery) params.set('q', searchQuery);

    try {
        const res = await fetch(`/api/artworks?${params.toString()}`);
        if (!res.ok) return;

        const data = await res.json();
        const artworks = data.artworks || [];
        totalPages = data.pagination?.totalPages || 1;

        if (!append) {
            galleryBox.innerHTML = '';
        }

        if (!append && artworks.length === 0) {
            galleryBox.innerHTML = `
                <div class="gallery-empty">
                    Nenhuma obra disponível encontrada${searchQuery ? ` para "${searchQuery}"` : ''}.
                </div>
            `;
            showMoreContainer.style.display = 'none';
            return;
        }

        artworks.forEach((art) => galleryBox.appendChild(createArtworkCard(art)));
        showMoreContainer.style.display = currentPage < totalPages ? 'block' : 'none';
    } catch (error) {
        console.error('Erro ao carregar galeria:', error);
    }
}

document.querySelectorAll('#categoryFilters .filter-chip').forEach((chip) => {
    chip.addEventListener('click', () => {
        document.querySelectorAll('#categoryFilters .filter-chip').forEach((c) => c.classList.remove('active'));
        chip.classList.add('active');
        selectedCategory = chip.dataset.category;
        currentPage = 1;
        fetchGallery({ append: false });
    });
});

if (showMoreBtn) {
    showMoreBtn.addEventListener('click', () => {
        if (currentPage < totalPages) {
            currentPage += 1;
            fetchGallery({ append: true });
        }
    });
}

window.onNatalartSearch = (q) => {
    searchQuery = q;
    currentPage = 1;
    fetchGallery({ append: false });
};

document.addEventListener('DOMContentLoaded', () => {
    fetchGallery({ append: false });
});
