const API_BASE = "https://dummyjson.com/products";

const categoriesListEl = document.getElementById("categoriesList");
const seeAllBtn = document.getElementById("seeAllBtn");
const productsContainerEl = document.getElementById("productsContainer");
const sectionTitleEl = document.getElementById("sectionTitle");
const itemsCountEl = document.getElementById("itemsCount");
const statusInfoEl = document.getElementById("statusInfo");

const modalEl = document.getElementById("productModal");
const modalBodyEl = document.getElementById("modalBody");
const modalCloseBtn = document.getElementById("modalClose");
const modalBackdropEl = document.getElementById("modalBackdrop");

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  }[ch]));
}

async function fetchProducts() {
  const res = await fetch(API_BASE);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json();
  return data.products;
}

async function fetchProductById(id) {
  const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}`);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return await res.json();
}

async function fetchCategories() {
  const res = await fetch(`${API_BASE}/categories`);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return await res.json();
}

async function fetchProductsByCategory(categorySlug) {
  const res = await fetch(
    `${API_BASE}/category/${encodeURIComponent(categorySlug)}`
  );
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json();
  return data.products;
}

function renderCategories(categories) {
  categoriesListEl.innerHTML = categories
    .map((cat) => {
      const slug = typeof cat === "string" ? cat : cat.slug;
      const name = typeof cat === "string" ? cat : cat.name;
      return `
        <li>
          <button class="category-btn" data-slug="${esc(slug)}" data-name="${esc(name)}">
            ${esc(name)}
          </button>
        </li>
      `;
    })
    .join("");
}

function renderProducts(products, title) {
  sectionTitleEl.textContent = title;
  itemsCountEl.textContent = `${products.length} шт.`;

  if (products.length === 0) {
    productsContainerEl.innerHTML = `<div class="state-message">Товарів у цій категорії не знайдено.</div>`;
    return;
  }

  productsContainerEl.innerHTML = products
    .map((product) => {
      const stockBadge =
        product.stock > 0
          ? `<span class="product-stock">В наявності</span>`
          : `<span class="product-stock out">Немає</span>`;

      return `
        <article class="product-card" data-id="${product.id}">
          <div class="product-media">
            <span class="product-tag">${esc(product.category)}</span>
            ${stockBadge}
            <img src="${esc(product.thumbnail)}" alt="${esc(product.title)}">
          </div>
          <div class="product-body">
            <div class="product-meta">★ ${esc(product.rating)} · ${esc(product.brand || "DummyJSON")}</div>
            <h3 class="product-title">${esc(product.title)}</h3>
            <p class="product-desc">${esc(product.description)}</p>
            <div class="product-footer">
              <div class="price-box">
                <span class="product-price">$${esc(product.price)}</span>
              </div>
              <span class="product-more">Детальніше →</span>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function setActiveCategory(activeSlug) {
  categoriesListEl.querySelectorAll(".category-btn").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.slug === activeSlug);
  });
  seeAllBtn.classList.toggle("active", activeSlug === null);
}

async function loadAllProducts() {
  statusInfoEl.textContent = "Оновлення каталогу...";
  productsContainerEl.innerHTML = `<div class="state-message">Завантаження всіх товарів...</div>`;

  try {
    const products = await fetchProducts();
    setActiveCategory(null);
    renderProducts(products, "Усі товари");
    statusInfoEl.textContent = `Усі товари: ${products.length}`;
  } catch (error) {
    console.error("Помилка завантаження товарів:", error);
    productsContainerEl.innerHTML = `<div class="state-message">Не вдалося завантажити товари з API.</div>`;
    statusInfoEl.textContent = "Помилка запиту";
  }
}

async function loadCategoryProducts(slug, name) {
  statusInfoEl.textContent = `Завантаження: ${name}...`;
  productsContainerEl.innerHTML = `<div class="state-message">Завантаження товарів категорії...</div>`;

  try {
    const products = await fetchProductsByCategory(slug);
    setActiveCategory(slug);
    renderProducts(products, name);
    statusInfoEl.textContent = `Категорія: ${name}`;
  } catch (error) {
    console.error(`Помилка завантаження категорії ${slug}:`, error);
    productsContainerEl.innerHTML = `<div class="state-message">Не вдалося завантажити товари категорії.</div>`;
    statusInfoEl.textContent = "Помилка запиту";
  }
}

async function openProductDetails(id) {
  modalEl.classList.remove("hidden");
  modalBodyEl.innerHTML = `<p>Завантаження інформації...</p>`;

  try {
    const product = await fetchProductById(id);
    modalBodyEl.innerHTML = `
      <div class="modal-grid">
        <div class="modal-thumb">
          <img src="${esc(product.thumbnail)}" alt="${esc(product.title)}">
        </div>
        <div class="modal-info">
          <h2>${esc(product.title)}</h2>
          <p>${esc(product.description)}</p>
          <div class="modal-specs">
            <span>Ціна: <strong>$${esc(product.price)}</strong></span>
            <span>Знижка: <strong>${esc(product.discountPercentage)}%</strong></span>
            <span>Рейтинг: <strong>★ ${esc(product.rating)}</strong></span>
            <span>На складі: <strong>${esc(product.stock)} шт.</strong></span>
            <span>Бренд: <strong>${esc(product.brand || "Не вказано")}</strong></span>
            <span>Категорія: <strong>${esc(product.category)}</strong></span>
          </div>
        </div>
      </div>
    `;
  } catch (error) {
    console.error(`Помилка завантаження товару ${id}:`, error);
    modalBodyEl.innerHTML = `<p>Не вдалося завантажити деталі товару.</p>`;
  }
}

function closeModal() {
  modalEl.classList.add("hidden");
}

categoriesListEl.addEventListener("click", (event) => {
  const btn = event.target.closest(".category-btn");
  if (!btn) return;
  loadCategoryProducts(btn.dataset.slug, btn.dataset.name);
});

seeAllBtn.addEventListener("click", () => {
  loadAllProducts();
});

productsContainerEl.addEventListener("click", (event) => {
  const card = event.target.closest(".product-card");
  if (!card) return;
  openProductDetails(card.dataset.id);
});

modalCloseBtn.addEventListener("click", closeModal);
modalBackdropEl.addEventListener("click", closeModal);
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeModal();
  }
});

async function init() {
  statusInfoEl.textContent = "Підключення до API...";
  productsContainerEl.innerHTML = `<div class="state-message">Завантаження даних...</div>`;

  try {
    const [categories, products] = await Promise.all([
      fetchCategories(),
      fetchProducts()
    ]);

    renderCategories(categories);
    renderProducts(products, "Усі товари");
    statusInfoEl.textContent = `Категорій: ${categories.length}`;
  } catch (error) {
    console.error("Помилка ініціалізації:", error);
    productsContainerEl.innerHTML = `<div class="state-message">Помилка підключення до DummyJSON API.</div>`;
    statusInfoEl.textContent = "Помилка завантаження";
  }
}

init();