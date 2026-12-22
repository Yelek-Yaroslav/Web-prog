const Store = {
    CART_KEY: 'shtrykh_cart',

    async api(url, options = {}) {
        const headers = { ...(options.headers || {}) };
        if (options.body && !headers['Content-Type']) {
            headers['Content-Type'] = 'application/json';
        }

        const res = await fetch(url, {
            credentials: 'same-origin',
            ...options,
            headers,
        });

        let payload = {};
        try {
            payload = await res.json();
        } catch (_) {
            payload = {};
        }

        if (!res.ok) {
            const err = new Error(payload.error || `Помилка запиту (${res.status})`);
            err.status = res.status;
            throw err;
        }
        return payload;
    },

    escapeHtml(value) {
        return String(value ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    },

    formatPrice(value) {
        return `${Number(value || 0).toFixed(2)} ₴`;
    },

    formatDate(raw) {
        if (!raw) return '';
        const date = new Date(raw.replace(' ', 'T'));
        if (Number.isNaN(date.getTime())) return raw;
        return date.toLocaleString('uk-UA', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    },

    statusLabel(status) {
        const labels = {
            new: 'Нове',
            processing: 'В обробці',
            completed: 'Виконано',
            cancelled: 'Скасовано',
        };
        return labels[status] || status;
    },

    getCart() {
        try {
            const raw = localStorage.getItem(this.CART_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch (_) {
            return [];
        }
    },

    saveCart(items) {
        localStorage.setItem(this.CART_KEY, JSON.stringify(items));
        this.updateCartBadge();
    },

    addToCart(product, qty = 1) {
        const items = this.getCart();
        const existing = items.find((item) => item.id === product.id);
        const amount = Math.max(1, Number(qty) || 1);

        if (existing) {
            existing.quantity = Math.min(product.stock || 99, existing.quantity + amount);
            existing.price = product.price;
            existing.name = product.name;
            existing.image = product.image;
        } else {
            items.push({
                id: product.id,
                name: product.name,
                price: product.price,
                image: product.image || '',
                quantity: Math.min(product.stock || 99, amount),
            });
        }
        this.saveCart(items);
    },

    updateCartBadge() {
        const badge = document.getElementById('cart-count');
        if (!badge) return;
        const totalQty = this.getCart().reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
        badge.textContent = String(totalQty);
    },

    async getCurrentUser() {
        try {
            const data = await this.api('api/auth.php?action=me');
            return data.user || null;
        } catch (_) {
            return null;
        }
    },

    renderProductCard(product) {
        const e = this.escapeHtml;
        const imgHtml = product.image
            ? `<img src="${e(product.image)}" alt="${e(product.name)}" loading="lazy">`
            : '<span>Немає фото</span>';

        return `
            <article class="product-card">
                ${product.is_sale ? '<span class="badge-sale">Акція</span>' : ''}
                <a href="product.html?id=${product.id}" class="product-thumb">${imgHtml}</a>
                <div class="product-body">
                    <div class="product-meta">${e(product.brand)} · ${e(product.category_name)}</div>
                    <a href="product.html?id=${product.id}" class="product-title">${e(product.name)}</a>
                    <div class="product-footer">
                        <div class="price-box">
                            ${product.old_price ? `<span class="price-old">${this.formatPrice(product.old_price)}</span>` : ''}
                            <span class="price-current">${this.formatPrice(product.price)}</span>
                        </div>
                        <button type="button" class="btn btn-primary btn-add-cart" data-id="${product.id}" ${product.stock <= 0 ? 'disabled' : ''}>
                            ${product.stock > 0 ? 'У кошик' : 'Немає'}
                        </button>
                    </div>
                </div>
            </article>
        `;
    },
};
