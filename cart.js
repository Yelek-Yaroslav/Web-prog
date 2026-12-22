document.addEventListener('DOMContentLoaded', async () => {
    const itemsEl = document.getElementById('cart-items');
    const layoutEl = document.getElementById('cart-layout');
    const qtyEl = document.getElementById('summary-qty');
    const totalEl = document.getElementById('summary-total');
    const checkoutForm = document.getElementById('checkout-form');
    const alertEl = document.getElementById('order-success');
    const checkoutCard = document.getElementById('checkout-card');

    if (!itemsEl) return;

    const user = await Store.getCurrentUser();
    if (user) {
        const nameInput = document.getElementById('customer-name');
        const phoneInput = document.getElementById('customer-phone');
        if (nameInput && !nameInput.value) nameInput.value = user.full_name || '';
        if (phoneInput && !phoneInput.value) phoneInput.value = user.phone || '';
    }

    function renderCart() {
        const items = Store.getCart();
        const e = Store.escapeHtml;

        if (!items.length) {
            itemsEl.innerHTML = '<div class="empty-state"><h3>Ваш кошик порожній</h3><p><a href="catalog.html" class="btn-link">Перейти до каталогу товарів</a></p></div>';
            if (checkoutCard) checkoutCard.style.display = 'none';
            qtyEl.textContent = '0';
            totalEl.textContent = Store.formatPrice(0);
            return;
        }

        if (checkoutCard) checkoutCard.style.display = '';
        let totalQty = 0;
        let totalSum = 0;

        itemsEl.innerHTML = items.map((item) => {
            const qty = Number(item.quantity) || 1;
            const subtotal = Number(item.price) * qty;
            totalQty += qty;
            totalSum += subtotal;

            const thumb = item.image
                ? `<img src="${e(item.image)}" alt="${e(item.name)}">`
                : '<span>Фото</span>';

            return `
                <div class="cart-item" data-id="${item.id}">
                    <div class="cart-item-thumb">${thumb}</div>
                    <div class="cart-item-info">
                        <h3><a href="product.html?id=${item.id}">${e(item.name)}</a></h3>
                        <div class="cart-item-price">${Store.formatPrice(item.price)} / шт.</div>
                    </div>
                    <div class="qty-control">
                        <button type="button" class="qty-dec" data-id="${item.id}">−</button>
                        <input type="number" class="qty-val" value="${qty}" min="1" max="99" data-id="${item.id}">
                        <button type="button" class="qty-inc" data-id="${item.id}">+</button>
                    </div>
                    <div class="cart-item-subtotal">${Store.formatPrice(subtotal)}</div>
                    <button type="button" class="btn-remove" data-id="${item.id}" title="Видалити">&times;</button>
                </div>
            `;
        }).join('');

        qtyEl.textContent = String(totalQty);
        totalEl.textContent = Store.formatPrice(totalSum);
    }

    itemsEl.addEventListener('click', (event) => {
        const items = Store.getCart();
        const incBtn = event.target.closest('.qty-inc');
        const decBtn = event.target.closest('.qty-dec');
        const remBtn = event.target.closest('.btn-remove');

        if (incBtn) {
            const item = items.find((i) => i.id === Number(incBtn.dataset.id));
            if (item) item.quantity = Math.min(99, item.quantity + 1);
            Store.saveCart(items);
            renderCart();
        } else if (decBtn) {
            const item = items.find((i) => i.id === Number(decBtn.dataset.id));
            if (item && item.quantity > 1) item.quantity -= 1;
            Store.saveCart(items);
            renderCart();
        } else if (remBtn) {
            const next = items.filter((i) => i.id !== Number(remBtn.dataset.id));
            Store.saveCart(next);
            renderCart();
        }
    });

    itemsEl.addEventListener('change', (event) => {
        const input = event.target.closest('.qty-val');
        if (!input) return;
        const items = Store.getCart();
        const item = items.find((i) => i.id === Number(input.dataset.id));
        if (item) {
            item.quantity = Math.max(1, Math.min(99, parseInt(input.value, 10) || 1));
            Store.saveCart(items);
            renderCart();
        }
    });

    checkoutForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const items = Store.getCart();
        if (!items.length) return;

        const submitBtn = checkoutForm.querySelector('button[type="submit"]');
        submitBtn.disabled = true;

        try {
            const result = await Store.api('api/orders.php', {
                method: 'POST',
                body: JSON.stringify({
                    customer_name: document.getElementById('customer-name').value.trim(),
                    customer_phone: document.getElementById('customer-phone').value.trim(),
                    delivery_address: document.getElementById('delivery-address').value.trim(),
                    items: items.map((i) => ({ id: i.id, quantity: i.quantity })),
                }),
            });

            Store.saveCart([]);
            checkoutForm.reset();
            layoutEl.style.display = 'none';
            alertEl.style.display = 'block';
            alertEl.innerHTML = `
                <h3>Замовлення №${result.order.id} успішно оформлено</h3>
                <p>Сума до сплати: <strong>${Store.formatPrice(result.order.total_amount)}</strong>. Найближчим часом наш менеджер зв'яжеться з вами.</p>
                <p style="margin-top: 12px;"><a href="catalog.html" class="btn btn-primary">Повернутися до каталогу</a></p>
            `;
        } catch (error) {
            alert(error.message);
        } finally {
            submitBtn.disabled = false;
        }
    });

    renderCart();
});
