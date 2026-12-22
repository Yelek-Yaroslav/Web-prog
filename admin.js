document.addEventListener('DOMContentLoaded', async () => {
    const user = await Store.getCurrentUser();
    if (!user || user.role !== 'admin') {
        alert('Доступ до адмін-панелі дозволено лише адміністратору (admin / admin).');
        window.location.href = 'auth.html';
        return;
    }

    const e = Store.escapeHtml;
    let categoriesCache = [];
    let productsCache = [];

    const tabs = document.querySelectorAll('.admin-tab');
    const panels = document.querySelectorAll('.admin-panel');
    tabs.forEach((tab) => {
        tab.addEventListener('click', () => {
            tabs.forEach((t) => t.classList.remove('active'));
            panels.forEach((p) => p.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById(tab.dataset.panel).classList.add('active');
        });
    });

    const saleCheckbox = document.getElementById('prod-sale');
    const oldPriceGroup = document.getElementById('old-price-group');
    const oldPriceInput = document.getElementById('prod-old-price');
    function toggleOldPrice() {
        oldPriceGroup.classList.toggle('is-hidden', !saleCheckbox.checked);
        if (!saleCheckbox.checked) oldPriceInput.value = '';
    }
    saleCheckbox.addEventListener('change', toggleOldPrice);

    async function loadStats() {
        const data = await Store.api('api/admin.php');
        document.getElementById('stat-products').textContent = String(data.stats.products);
        document.getElementById('stat-categories').textContent = String(data.stats.categories);
        document.getElementById('stat-orders').textContent = String(data.stats.orders);
        document.getElementById('stat-revenue').textContent = Store.formatPrice(data.stats.revenue);
    }

    async function loadCategories() {
        const data = await Store.api('api/categories.php');
        categoriesCache = data.categories || [];

        const select = document.getElementById('prod-category');
        select.innerHTML = categoriesCache.map((c) => `<option value="${c.id}">${e(c.name)}</option>`).join('');

        const tbody = document.getElementById('admin-categories-tbody');
        tbody.innerHTML = categoriesCache.map((c) => `
            <tr>
                <td>${c.id}</td>
                <td>${e(c.name)}</td>
                <td>${c.product_count}</td>
                <td>
                    <div class="table-actions">
                        <button type="button" class="btn btn-outline btn-sm btn-cat-edit" data-id="${c.id}">Редагувати</button>
                        <button type="button" class="btn btn-danger btn-sm btn-cat-del" data-id="${c.id}">Видалити</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    async function loadProducts() {
        const data = await Store.api('api/products.php?sort=newest');
        productsCache = data.products || [];

        const tbody = document.getElementById('admin-products-tbody');
        tbody.innerHTML = productsCache.map((p) => `
            <tr>
                <td>${p.id}</td>
                <td>${e(p.name)}</td>
                <td>${e(p.category_name)}</td>
                <td>${e(p.brand)}</td>
                <td>${Store.formatPrice(p.price)}</td>
                <td>${p.stock} шт.</td>
                <td>${p.is_sale ? '<span class="sale-tag">Акція</span>' : 'Звичайний'}</td>
                <td>
                    <div class="table-actions">
                        <button type="button" class="btn btn-outline btn-sm btn-prod-edit" data-id="${p.id}">Редагувати</button>
                        <button type="button" class="btn btn-danger btn-sm btn-prod-del" data-id="${p.id}">Видалити</button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    async function loadOrders() {
        const data = await Store.api('api/orders.php?scope=all');
        const orders = data.orders || [];
        const tbody = document.getElementById('admin-orders-tbody');

        if (!orders.length) {
            tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:var(--text-muted);">Замовлень ще немає.</td></tr>';
            return;
        }

        tbody.innerHTML = orders.map((o) => `
            <tr>
                <td>#${o.id}</td>
                <td>${Store.formatDate(o.created_at)}</td>
                <td>${e(o.customer_name)}<br><small style="color:var(--text-muted);">${e(o.customer_phone)}</small></td>
                <td>${e(o.delivery_address)}</td>
                <td>${o.items.map((i) => `${e(i.product_name)} × ${i.quantity}`).join('<br>')}</td>
                <td><strong>${Store.formatPrice(o.total_amount)}</strong></td>
                <td>
                    <select class="status-select" data-id="${o.id}">
                        <option value="new" ${o.status === 'new' ? 'selected' : ''}>Нове</option>
                        <option value="processing" ${o.status === 'processing' ? 'selected' : ''}>В обробці</option>
                        <option value="completed" ${o.status === 'completed' ? 'selected' : ''}>Виконано</option>
                        <option value="cancelled" ${o.status === 'cancelled' ? 'selected' : ''}>Скасовано</option>
                    </select>
                </td>
            </tr>
        `).join('');
    }

    const prodForm = document.getElementById('product-form');
    const prodCancelBtn = document.getElementById('prod-cancel-btn');
    const prodSubmitBtn = document.getElementById('prod-submit-btn');
    const prodFormTitle = document.getElementById('product-form-title');

    function resetProdForm() {
        prodForm.reset();
        document.getElementById('prod-id').value = '';
        prodFormTitle.textContent = 'Додати новий товар';
        prodSubmitBtn.textContent = 'Додати товар';
        prodCancelBtn.style.display = 'none';
        toggleOldPrice();
    }

    prodCancelBtn.addEventListener('click', resetProdForm);

    prodForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const id = Number(document.getElementById('prod-id').value || 0);
        const payload = {
            id,
            name: document.getElementById('prod-name').value.trim(),
            category_id: Number(document.getElementById('prod-category').value),
            brand: document.getElementById('prod-brand').value.trim(),
            price: Number(document.getElementById('prod-price').value),
            stock: Number(document.getElementById('prod-stock').value),
            color: document.getElementById('prod-color').value.trim(),
            image: document.getElementById('prod-image').value.trim(),
            is_sale: saleCheckbox.checked,
            old_price: oldPriceInput.value !== '' ? Number(oldPriceInput.value) : null,
            description: document.getElementById('prod-desc').value.trim(),
        };

        try {
            await Store.api('api/products.php', {
                method: id ? 'PUT' : 'POST',
                body: JSON.stringify(payload),
            });
            resetProdForm();
            await Promise.all([loadProducts(), loadCategories(), loadStats()]);
        } catch (error) {
            alert(error.message);
        }
    });

    document.getElementById('admin-products-tbody').addEventListener('click', async (event) => {
        const editBtn = event.target.closest('.btn-prod-edit');
        const delBtn = event.target.closest('.btn-prod-del');

        if (editBtn) {
            const p = productsCache.find((x) => x.id === Number(editBtn.dataset.id));
            if (!p) return;
            document.getElementById('prod-id').value = String(p.id);
            document.getElementById('prod-name').value = p.name;
            document.getElementById('prod-category').value = String(p.category_id);
            document.getElementById('prod-brand').value = p.brand;
            document.getElementById('prod-price').value = String(p.price);
            document.getElementById('prod-stock').value = String(p.stock);
            document.getElementById('prod-color').value = p.color || '';
            document.getElementById('prod-image').value = p.image || '';
            saleCheckbox.checked = Boolean(p.is_sale);
            oldPriceInput.value = p.old_price !== null ? String(p.old_price) : '';
            document.getElementById('prod-desc').value = p.description || '';
            toggleOldPrice();

            prodFormTitle.textContent = `Редагувати товар #${p.id}`;
            prodSubmitBtn.textContent = 'Зберегти зміни';
            prodCancelBtn.style.display = 'inline-flex';
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (delBtn) {
            if (!confirm('Видалити цей товар?')) return;
            try {
                await Store.api(`api/products.php?id=${delBtn.dataset.id}`, { method: 'DELETE' });
                await Promise.all([loadProducts(), loadCategories(), loadStats()]);
            } catch (error) {
                alert(error.message);
            }
        }
    });

    const catForm = document.getElementById('category-form');
    const catCancelBtn = document.getElementById('cat-cancel-btn');
    const catSubmitBtn = document.getElementById('cat-submit-btn');
    const catFormTitle = document.getElementById('category-form-title');

    function resetCatForm() {
        catForm.reset();
        document.getElementById('cat-id').value = '';
        catFormTitle.textContent = 'Додати категорію';
        catSubmitBtn.textContent = 'Додати';
        catCancelBtn.style.display = 'none';
    }

    catCancelBtn.addEventListener('click', resetCatForm);

    catForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const id = Number(document.getElementById('cat-id').value || 0);
        const name = document.getElementById('cat-name').value.trim();

        try {
            await Store.api('api/categories.php', {
                method: id ? 'PUT' : 'POST',
                body: JSON.stringify({ id, name }),
            });
            resetCatForm();
            await Promise.all([loadCategories(), loadStats()]);
        } catch (error) {
            alert(error.message);
        }
    });

    document.getElementById('admin-categories-tbody').addEventListener('click', async (event) => {
        const editBtn = event.target.closest('.btn-cat-edit');
        const delBtn = event.target.closest('.btn-cat-del');

        if (editBtn) {
            const c = categoriesCache.find((x) => x.id === Number(editBtn.dataset.id));
            if (!c) return;
            document.getElementById('cat-id').value = String(c.id);
            document.getElementById('cat-name').value = c.name;
            catFormTitle.textContent = `Редагувати категорію #${c.id}`;
            catSubmitBtn.textContent = 'Зберегти';
            catCancelBtn.style.display = 'inline-flex';
        } else if (delBtn) {
            if (!confirm('Видалити цю категорію?')) return;
            try {
                await Store.api(`api/categories.php?id=${delBtn.dataset.id}`, { method: 'DELETE' });
                await Promise.all([loadCategories(), loadStats()]);
            } catch (error) {
                alert(error.message);
            }
        }
    });

    document.getElementById('admin-orders-tbody').addEventListener('change', async (event) => {
        const select = event.target.closest('.status-select');
        if (!select) return;
        try {
            await Store.api('api/orders.php', {
                method: 'PATCH',
                body: JSON.stringify({ id: Number(select.dataset.id), status: select.value }),
            });
            await loadStats();
        } catch (error) {
            alert(error.message);
        }
    });

    try {
        await Promise.all([loadCategories(), loadProducts(), loadOrders(), loadStats()]);
    } catch (error) {
        alert(error.message);
    }
});
