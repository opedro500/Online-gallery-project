function formatPrice(value) {
    return Number(value || 0).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });
}

function renderCart() {
    const items = window.NatalartCart.getCart();
    const list = document.getElementById('cartItemsList');
    const totalEl = document.getElementById('cartTotalValue');
    const checkoutBtn = document.getElementById('checkoutBtn');

    list.innerHTML = '';

    if (!items.length) {
        list.innerHTML = '<div class="empty-state">Seu carrinho está vazio. Explore a galeria para adicionar obras!</div>';
        totalEl.textContent = formatPrice(0);
        return;
    }

    let total = 0;

    items.forEach((item) => {
        const qty = item.quantity || 1;
        const maxQty = item.maxQuantity || qty;
        total += Number(item.price || 0) * qty;

        const card = document.createElement('div');
        card.className = 'cart-item-card';
        card.innerHTML = `
            <img src="${item.imageUrl}" alt="${item.title}">
            <div class="cart-item-info">
                <h3><a href="/artwork?id=${item.id}" style="color: inherit;">${item.title}</a></h3>
                <p style="font-size: 0.85rem; color: #555;">Artista: ${item.sellerName}</p>
                <p style="font-weight: 600; margin-top: 4px;">${formatPrice(item.price)} x ${qty} = ${formatPrice(item.price * qty)}</p>
                ${
                    maxQty > 1
                        ? `<div class="btn-group" style="margin-top: 8px; align-items: center;">
                               <button type="button" class="btn-secondary btn-sm dec-qty-btn">-</button>
                               <span>${qty} / ${maxQty}</span>
                               <button type="button" class="btn-secondary btn-sm inc-qty-btn">+</button>
                           </div>`
                        : ''
                }
            </div>
            <button type="button" class="btn-danger remove-item-btn">Remover</button>
        `;
        const decBtn = card.querySelector('.dec-qty-btn');
        const incBtn = card.querySelector('.inc-qty-btn');
        if (decBtn) {
            decBtn.addEventListener('click', () => {
                if (qty > 1) {
                    window.NatalartCart.updateQuantity(item.id, qty - 1);
                    renderCart();
                }
            });
        }
        if (incBtn) {
            incBtn.addEventListener('click', () => {
                if (qty < maxQty) {
                    window.NatalartCart.updateQuantity(item.id, qty + 1);
                    renderCart();
                }
            });
        }
        card.querySelector('.remove-item-btn').addEventListener('click', () => {
            window.NatalartCart.removeFromCart(item.id);
            renderCart();
        });
        list.appendChild(card);
    });

    totalEl.textContent = formatPrice(total);
}

async function showEmptyCartPopup() {
    await window.NatalartPopup.alert({
        title: 'Carrinho vazio',
        message: 'Adicione pelo menos uma obra ao carrinho antes de finalizar a compra.',
        type: 'warning',
        okText: 'Fechar',
        actionLink: { label: 'Explorar Galeria', href: '/home#gallery-section' }
    });
}

document.getElementById('checkoutBtn').addEventListener('click', (e) => {
    if (window.NatalartCart.getCart().length === 0) {
        e.preventDefault();
        showEmptyCartPopup();
    }
});

document.getElementById('checkoutForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const items = window.NatalartCart.getCart();
    if (!items.length) {
        await showEmptyCartPopup();
        return;
    }

    const msg = document.getElementById('checkoutMsg');
    const btn = document.getElementById('checkoutBtn');
    msg.className = 'feedback-msg';
    msg.textContent = '';
    btn.disabled = true;
    btn.textContent = 'Processando pedido...';

    try {
        const res = await fetch('/api/orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                items: items.map((i) => ({ artworkId: i.id, quantity: i.quantity || 1 })),
                shippingAddress: {
                    street: document.getElementById('street').value.trim(),
                    neighborhood: document.getElementById('neighborhood').value.trim(),
                    city: document.getElementById('city').value.trim(),
                    notes: document.getElementById('notes').value.trim()
                }
            })
        });
        const data = await res.json();

        if (res.ok) {
            window.NatalartCart.clearCart();
            renderCart();
            document.getElementById('checkoutForm').reset();
            document.getElementById('city').value = 'Natal - RN';

            const successBox = document.getElementById('checkoutSuccessBox');
            document.getElementById('checkoutSuccessText').textContent =
                `Pedido #${data.order._id} confirmado no valor de ${formatPrice(data.order.totalPrice)}.`;
            successBox.style.display = 'flex';
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
            msg.className = 'feedback-msg error';
            msg.textContent = data.error || 'Não foi possível finalizar a compra.';
        }
    } catch {
        msg.className = 'feedback-msg error';
        msg.textContent = 'Erro de comunicação com o servidor.';
    } finally {
        btn.textContent = 'Finalizar Compra';
        btn.disabled = false;
    }
});

document.addEventListener('DOMContentLoaded', async () => {
    renderCart();
    try {
        const res = await fetch('/api/users/me');
        if (res.ok) {
            const { user } = await res.json();
            const neighborhood = document.getElementById('neighborhood');
            if (neighborhood && !neighborhood.value && user?.district) {
                neighborhood.value = user.district;
            }
        }
    } catch {
        // Ignora preenchimento automático se falhar
    }
});
