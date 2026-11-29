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

let currentArtworks = [];

const artworkForm = document.getElementById('artworkForm');
const artworkIdInput = document.getElementById('artworkId');
const imageInput = document.getElementById('image');
const imagePreview = document.getElementById('imagePreview');
const formTitle = document.getElementById('formTitle');
const submitBtn = document.getElementById('submitArtworkBtn');
const cancelEditBtn = document.getElementById('cancelEditBtn');
const artworkMsg = document.getElementById('artworkMsg');

imageInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) {
        imagePreview.src = URL.createObjectURL(file);
        imagePreview.style.display = 'block';
    }
});

function resetForm() {
    artworkForm.reset();
    artworkIdInput.value = '';
    imagePreview.src = '';
    imagePreview.style.display = 'none';
    formTitle.textContent = 'Publicar Nova Obra';
    submitBtn.textContent = 'Publicar Obra';
    cancelEditBtn.style.display = 'none';
}

cancelEditBtn.addEventListener('click', () => {
    resetForm();
    artworkMsg.textContent = '';
});

function startEdit(artwork) {
    artworkIdInput.value = artwork._id;
    document.getElementById('title').value = artwork.title || '';
    document.getElementById('category').value = artwork.category || '';
    document.getElementById('price').value = artwork.price ?? '';
    document.getElementById('quantity').value = artwork.quantity ?? 1;
    document.getElementById('status').value = artwork.status || 'available';
    document.getElementById('dimensions').value = artwork.dimensions || '';
    document.getElementById('year').value = artwork.year || '';
    document.getElementById('description').value = artwork.description || '';

    if (artwork.imageUrl) {
        imagePreview.src = artwork.imageUrl;
        imagePreview.style.display = 'block';
    }

    formTitle.textContent = 'Editar Obra';
    submitBtn.textContent = 'Salvar Alterações';
    cancelEditBtn.style.display = 'inline-flex';
    const formSection = document.getElementById('artworkFormSection');
    if (formSection) formSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

async function deleteArtworkById(id) {
    const confirmed = await window.NatalartPopup.confirm({
        title: 'Excluir Obra',
        message: 'Tem certeza que deseja excluir esta obra? Esta ação não pode ser desfeita.',
        confirmText: 'Excluir',
        cancelText: 'Cancelar',
        danger: true
    });
    if (!confirmed) return;

    const response = await fetch(`/api/artworks/${id}`, { method: 'DELETE' });
    const data = await response.json();

    if (response.ok) {
        if (artworkIdInput.value === id) resetForm();
        await loadMyArtworks();
    } else {
        await window.NatalartPopup.alert({
            title: 'Erro ao excluir',
            message: data.error || 'Erro ao excluir obra.',
            type: 'error'
        });
    }
}

function renderArtworks(artworks) {
    const container = document.getElementById('myArtworksList');
    container.innerHTML = '';

    if (!artworks.length) {
        container.innerHTML = '<div class="empty-state">Você ainda não publicou nenhuma obra. Use o formulário acima para começar!</div>';
        return;
    }

    artworks.forEach((art) => {
        const card = document.createElement('article');
        card.className = 'artwork-card';

        const formattedPrice = Number(art.price).toLocaleString('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        });

        const qty = art.quantity ?? 1;
        card.innerHTML = `
            <img src="${art.imageUrl}" alt="${art.title}">
            <div class="artwork-card-body">
                <h3>${art.title}</h3>
                <div class="artwork-meta">
                    <span>${CATEGORY_LABELS[art.category] || art.category}</span>
                    <span class="role-badge">${STATUS_LABELS[art.status] || art.status}</span>
                </div>
                <div class="artwork-meta">
                    <span class="artwork-price">${formattedPrice}</span>
                    <span>Estoque: <strong>${qty}</strong></span>
                </div>
                <div class="artwork-actions">
                    <button type="button" class="btn-secondary edit-btn">Editar</button>
                    <button type="button" class="btn-danger delete-btn">Excluir</button>
                </div>
            </div>
        `;

        card.querySelector('.edit-btn').addEventListener('click', () => startEdit(art));
        card.querySelector('.delete-btn').addEventListener('click', () => deleteArtworkById(art._id));
        container.appendChild(card);
    });
}

async function loadMyArtworks() {
    const response = await fetch('/api/artworks/mine');
    if (response.status === 401) {
        window.location.href = '/login';
        return;
    }
    if (response.status === 403) {
        window.location.href = '/profile';
        return;
    }
    currentArtworks = await response.json();
    renderArtworks(currentArtworks);
}

artworkForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    artworkMsg.className = 'feedback-msg';
    artworkMsg.textContent = '';

    const editingId = artworkIdInput.value;
    const file = imageInput.files[0];

    if (!editingId && !file) {
        artworkMsg.className = 'feedback-msg error';
        artworkMsg.textContent = 'Selecione uma imagem para publicar a obra.';
        return;
    }

    submitBtn.disabled = true;

    try {
        const formData = new FormData();
        formData.append('title', document.getElementById('title').value.trim());
        formData.append('category', document.getElementById('category').value);
        formData.append('price', document.getElementById('price').value);
        formData.append('quantity', document.getElementById('quantity').value);
        formData.append('status', document.getElementById('status').value);
        formData.append('dimensions', document.getElementById('dimensions').value.trim());
        const yearVal = document.getElementById('year').value;
        if (yearVal) formData.append('year', yearVal);
        formData.append('description', document.getElementById('description').value.trim());
        if (file) formData.append('image', file);

        const url = editingId ? `/api/artworks/${editingId}` : '/api/artworks';
        const method = editingId ? 'PUT' : 'POST';

        const response = await fetch(url, { method, body: formData });
        const data = await response.json();

        if (response.ok) {
            artworkMsg.className = 'feedback-msg success';
            artworkMsg.textContent = editingId ? 'Obra atualizada com sucesso!' : 'Obra publicada com sucesso!';
            resetForm();
            await loadMyArtworks();
        } else {
            artworkMsg.className = 'feedback-msg error';
            artworkMsg.textContent = data.error || 'Erro ao salvar obra.';
        }
    } catch {
        artworkMsg.className = 'feedback-msg error';
        artworkMsg.textContent = 'Erro de comunicação com o servidor.';
    } finally {
        submitBtn.disabled = false;
    }
});

document.addEventListener('DOMContentLoaded', loadMyArtworks);
