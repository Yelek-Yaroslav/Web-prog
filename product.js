document.addEventListener('DOMContentLoaded', async () => {
    const detailEl = document.getElementById('product-detail');
    const relatedEl = document.getElementById('related-products');
    const breadcrumbEl = document.getElementById('product-breadcrumb');
    if (!detailEl) return;

    const id = Number(new URLSearchParams(window.location.search).get('id') || 0);
    if (!id) {
        detailEl.innerHTML = '<div class="empty-state"><h3>Товар не вказано</h3><p><a href="catalog.html" class="btn-link">Повернутися до каталогу</a></p></div>';
        return;
    }

    try {
        const data = await Store.api(`api/products.php?id=${id}`);
        const product = data.product;
        const e = Store.escapeHtml;

        document.title = `${product.name} - Штрих`;

        if (breadcrumbEl) {
            breadcrumbEl.innerHTML = `
                <a href="index.html">Головна</a>
                <span>/</span>
                <a href="catalog.html">Каталог</a>
                <span>/</span>
                <a href="catalog.html?category=${product.category_id}">${e(product.category_name)}</a>
                <span>/</span>
                <span>${e(product.name)}</span>
            `;
        }

        const inStock = product.stock > 0;
        const imgHtml = product.image
            ? `<img src="${e(product.image)}" alt="${e(product.name)}">`
            : '<span>Немає фото</span>';

        detailEl.innerHTML = `
            <div class="product-detail-card">
                <div class="product-gallery">
                    ${product.is_sale ? '<span class="badge-sale">Акція</span>' : ''}
                    ${imgHtml}
                </div>
                <div class="product-info">
                    <h1>${e(product.name)}</h1>
                    <span class="stock-badge ${inStock ? 'in-stock' : 'out-of-stock'}">
                        ${inStock ? `В наявності (${product.stock} шт.)` : 'Немає в наявності'}
                    </span>
                    <div class="detail-price">
                        <span class="price-current">${Store.formatPrice(product.price)}</span>
                        ${product.old_price ? `<span class="price-old">${Store.formatPrice(product.old_price)}</span>` : ''}
                    </div>
                    <p class="detail-description">${e(product.description || 'Опис товару уточнюється.')}</p>
                    <div class="buy-row">
                        <div class="qty-control">
                            <button type="button" id="qty-minus">−</button>
                            <input type="number" id="qty-input" value="1" min="1" max="${Math.max(1, product.stock)}">
                            <button type="button" id="qty-plus">+</button>
                        </div>
                        <button type="button" class="btn btn-accent" id="buy-btn" ${inStock ? '' : 'disabled'}>
                            Додати в кошик
                        </button>
                    </div>
                    <table class="specs-table">
                        <tr><td>Категорія</td><td>${e(product.category_name)}</td></tr>
                        <tr><td>Виробник</td><td>${e(product.brand)}</td></tr>
                        <tr><td>Колір</td><td>${e(product.color || 'Не вказано')}</td></tr>
                        <tr><td>Залишок на складі</td><td>${product.stock} шт.</td></tr>
                    </table>
                </div>
            </div>
        `;

        const qtyInput = document.getElementById('qty-input');
        document.getElementById('qty-minus').addEventListener('click', () => {
            qtyInput.value = String(Math.max(1, (Number(qtyInput.value) || 1) - 1));
        });
        document.getElementById('qty-plus').addEventListener('click', () => {
            qtyInput.value = String(Math.min(Math.max(1, product.stock), (Number(qtyInput.value) || 1) + 1));
        });
        document.getElementById('buy-btn').addEventListener('click', () => {
            Store.addToCart(product, Number(qtyInput.value) || 1);
            const btn = document.getElementById('buy-btn');
            btn.textContent = 'Додано в кошик';
            setTimeout(() => {
                btn.textContent = 'Додати в кошик';
            }, 1000);
        });

        if (relatedEl) {
            const relData = await Store.api(`api/products.php?category=${product.category_id}`);
            const related = (relData.products || []).filter((p) => p.id !== product.id).slice(0, 4);
            window.__catalogProducts = related;
            relatedEl.innerHTML = related.length
                ? related.map((p) => Store.renderProductCard(p)).join('')
                : '<div class="empty-state">Схожих товарів поки немає.</div>';
        }
    } catch (error) {
        detailEl.innerHTML = `<div class="empty-state"><h3>${Store.escapeHtml(error.message)}</h3><p><a href="catalog.html" class="btn-link">Повернутися до каталогу</a></p></div>`;
    }
});
