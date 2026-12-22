async function syncHeaderState() {
    Store.updateCartBadge();
    const user = await Store.getCurrentUser();
    const actions = document.querySelector('.header-actions');
    if (!actions) return;

    const authLink = actions.querySelector('a[href="auth.html"], a[href="profile.html"]');
    if (authLink) {
        if (user) {
            authLink.href = 'profile.html';
            authLink.textContent = user.login || 'Кабінет';
        } else {
            authLink.href = 'auth.html';
            authLink.textContent = 'Увійти';
        }
    }

    const adminNavLink = document.querySelector('.main-nav a[href="admin.html"]');
    if (adminNavLink) {
        adminNavLink.style.display = user && user.role === 'admin' ? 'inline-block' : 'none';
    }
}

async function initHomePage() {
    const categoriesEl = document.getElementById('home-categories');
    const salesEl = document.getElementById('home-sales');
    const newEl = document.getElementById('home-new');
    const countEl = document.getElementById('hero-products-count');

    if (!categoriesEl && !salesEl && !newEl) return;

    try {
        const [catData, prodData] = await Promise.all([
            Store.api('api/categories.php'),
            Store.api('api/products.php?sort=newest'),
        ]);

        const categories = catData.categories || [];
        const products = prodData.products || [];

        if (countEl) {
            countEl.textContent = String(products.length);
        }

        if (categoriesEl) {
            categoriesEl.innerHTML = categories.map((cat) => `
                <a href="catalog.html?category=${cat.id}" class="category-card">
                    <span class="category-name">${Store.escapeHtml(cat.name)}</span>
                    <span class="category-count">${cat.product_count}</span>
                </a>
            `).join('');
        }

        if (salesEl) {
            const saleItems = products.filter((p) => p.is_sale).slice(0, 4);
            salesEl.innerHTML = saleItems.length
                ? saleItems.map((p) => Store.renderProductCard(p)).join('')
                : '<div class="empty-state">Наразі акційних пропозицій немає.</div>';
        }

        if (newEl) {
            const newestItems = products.slice(0, 4);
            newEl.innerHTML = newestItems.length
                ? newestItems.map((p) => Store.renderProductCard(p)).join('')
                : '<div class="empty-state">Каталог порожній.</div>';
        }

        window.__homeProducts = products;
    } catch (error) {
        if (salesEl) {
            salesEl.innerHTML = `<div class="empty-state">${Store.escapeHtml(error.message)}</div>`;
        }
    }
}

document.addEventListener('click', async (event) => {
    const btn = event.target.closest('.btn-add-cart');
    if (!btn) return;

    const id = Number(btn.dataset.id);
    if (!id) return;

    try {
        let product = (window.__homeProducts || []).find((p) => p.id === id)
            || (window.__catalogProducts || []).find((p) => p.id === id);

        if (!product) {
            const data = await Store.api(`api/products.php?id=${id}`);
            product = data.product;
        }

        Store.addToCart(product, 1);
        const original = btn.textContent;
        btn.textContent = 'Додано';
        btn.disabled = true;
        setTimeout(() => {
            btn.textContent = original;
            btn.disabled = false;
        }, 700);
    } catch (error) {
        alert(error.message);
    }
});

document.addEventListener('DOMContentLoaded', () => {
    syncHeaderState();
    initHomePage();
});
