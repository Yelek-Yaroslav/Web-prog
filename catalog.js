document.addEventListener('DOMContentLoaded', async () => {
    const gridEl = document.getElementById('catalog-grid');
    if (!gridEl) return;

    const catListEl = document.getElementById('filter-categories');
    const brandListEl = document.getElementById('filter-brands');
    const colorListEl = document.getElementById('filter-colors');
    const priceMinEl = document.getElementById('price-min');
    const priceMaxEl = document.getElementById('price-max');
    const saleEl = document.getElementById('filter-sale');
    const sortEl = document.getElementById('sort-select');
    const searchEl = document.getElementById('search-input');
    const countEl = document.getElementById('catalog-count');
    const titleEl = document.getElementById('catalog-title');
    const resetBtn = document.getElementById('reset-filters');

    const params = new URLSearchParams(window.location.search);
    const initialCategory = params.get('category') || '';
    const initialQuery = params.get('q') || '';
    const initialSale = params.get('sale') === '1';
    const initialSort = params.get('sort') || 'newest';

    if (searchEl) searchEl.value = initialQuery;
    if (saleEl) saleEl.checked = initialSale;
    if (sortEl) sortEl.value = initialSort;

    let facetsLoaded = false;

    function getCheckedValues(container) {
        return Array.from(container.querySelectorAll('input[type="checkbox"]:checked')).map((el) => el.value);
    }

    function renderCheckboxList(container, items, name, selectedValues = []) {
        container.innerHTML = items.map((item) => {
            const val = typeof item === 'object' ? String(item.id) : String(item);
            const label = typeof item === 'object' ? item.name : item;
            const checked = selectedValues.includes(val) ? 'checked' : '';
            return `
                <label class="filter-option">
                    <input type="checkbox" name="${name}" value="${Store.escapeHtml(val)}" ${checked}>
                    <span>${Store.escapeHtml(label)}</span>
                </label>
            `;
        }).join('');
    }

    async function loadCategories() {
        const data = await Store.api('api/categories.php');
        const selected = initialCategory ? initialCategory.split(',') : [];
        renderCheckboxList(catListEl, data.categories || [], 'category', selected);
    }

    async function loadProducts() {
        const query = new URLSearchParams();
        const cats = getCheckedValues(catListEl);
        const brands = getCheckedValues(brandListEl);
        const colors = getCheckedValues(colorListEl);
        const q = searchEl ? searchEl.value.trim() : '';

        if (cats.length) query.set('category', cats.join(','));
        if (brands.length) query.set('brand', brands.join(','));
        if (colors.length) query.set('color', colors.join(','));
        if (q) query.set('q', q);
        if (priceMinEl.value !== '') query.set('min', priceMinEl.value);
        if (priceMaxEl.value !== '') query.set('max', priceMaxEl.value);
        if (saleEl.checked) query.set('sale', '1');
        if (sortEl.value) query.set('sort', sortEl.value);

        gridEl.innerHTML = '<div class="empty-state">Завантаження товарів...</div>';

        try {
            const data = await Store.api(`api/products.php?${query.toString()}`);
            const products = data.products || [];
            window.__catalogProducts = products;

            if (!facetsLoaded && data.facets) {
                renderCheckboxList(brandListEl, data.facets.brands || [], 'brand');
                renderCheckboxList(colorListEl, data.facets.colors || [], 'color');
                facetsLoaded = true;
            }

            countEl.textContent = `Знайдено товарів: ${products.length}`;
            titleEl.textContent = q
                ? `Пошук: «${q}»`
                : (saleEl.checked ? 'Акційні пропозиції' : 'Каталог товарів');

            if (!products.length) {
                gridEl.innerHTML = '<div class="empty-state"><h3>Товари не знайдено</h3><p>Спробуйте змінити фільтри або пошуковий запит.</p></div>';
                return;
            }

            gridEl.innerHTML = products.map((p) => Store.renderProductCard(p)).join('');
        } catch (error) {
            gridEl.innerHTML = `<div class="empty-state">${Store.escapeHtml(error.message)}</div>`;
        }
    }

    [catListEl, brandListEl, colorListEl].forEach((el) => {
        el.addEventListener('change', loadProducts);
    });
    saleEl.addEventListener('change', loadProducts);
    sortEl.addEventListener('change', loadProducts);
    priceMinEl.addEventListener('input', loadProducts);
    priceMaxEl.addEventListener('input', loadProducts);

    resetBtn.addEventListener('click', () => {
        document.querySelectorAll('.filters-panel input[type="checkbox"]').forEach((cb) => {
            cb.checked = false;
        });
        priceMinEl.value = '';
        priceMaxEl.value = '';
        if (searchEl) searchEl.value = '';
        sortEl.value = 'newest';
        window.history.replaceState({}, '', 'catalog.html');
        loadProducts();
    });

    try {
        await loadCategories();
        await loadProducts();
    } catch (error) {
        gridEl.innerHTML = `<div class="empty-state">${Store.escapeHtml(error.message)}</div>`;
    }
});
