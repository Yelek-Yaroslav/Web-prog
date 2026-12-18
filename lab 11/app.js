$(function () {
  let allProducts = [];
  let selectedCategory = "all";
  let onlyFavorites = false;
  const favorites = new Set();

  const $grid = $("#productsGrid");
  const $categoryPills = $("#categoryPills");
  const $manufacturerSelect = $("#manufacturerSelect");
  const $searchInput = $("#searchInput");
  const $minPriceInput = $("#minPriceInput");
  const $maxPriceInput = $("#maxPriceInput");
  const $sortSelect = $("#sortSelect");
  const $loadStatus = $("#loadStatus");
  const $modal = $("#productModal");
  const $modalContent = $("#modalContent");

function esc(value) {
  return $("<div>").text(String(value ?? "")).html();
}

  function formatPrice(value) {
    return value.toLocaleString("uk-UA") + " ₴";
  }

  function populateControls(data) {
    const categoriesMap = new Map();
    const manufacturers = new Set();

    $.each(data, function (_, item) {
      categoriesMap.set(item.category, item.categoryLabel);
      manufacturers.add(item.manufacturer);
    });

    $("#categoriesCount").text(categoriesMap.size + " напрямів");

    $categoryPills.empty();
    $categoryPills.append(
      $("<button>", {
        type: "button",
        class: "cat-pill active",
        "data-category": "all",
        text: "Усі категорії"
      })
    );

    categoriesMap.forEach(function (label, slug) {
      $categoryPills.append(
        $("<button>", {
          type: "button",
          class: "cat-pill",
          "data-category": slug,
          text: label
        })
      );
    });

    const sortedBrands = Array.from(manufacturers).sort();
    $.each(sortedBrands, function (_, brand) {
      $manufacturerSelect.append(
        $("<option>", { value: brand, text: brand })
      );
    });
  }

  function renderProducts(list) {
    $grid.empty();
    $("#shownCount").text(list.length);
    $("#totalBadge").text(list.length);

    if (list.length === 0) {
      $("#avgPrice").text("0 ₴");
      $grid.append(
        $("<div>", {
          class: "empty-state",
          text: "За заданими критеріями товарів не знайдено."
        })
      );
      return;
    }

    const totalSum = list.reduce(function (acc, item) {
      return acc + item.price;
    }, 0);
    $("#avgPrice").text(formatPrice(Math.round(totalSum / list.length)));

    $.each(list, function (_, item) {
      const isFav = favorites.has(item.id);
      const $card = $(`
        <article class="product-card" data-id="${item.id}">
          <div class="product-media">
            <span class="card-cat-badge">${esc(item.categoryLabel)}</span>
            <button type="button" class="fav-btn ${isFav ? "active" : ""}" data-id="${item.id}" title="Додати в обране">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
              </svg>
            </button>
            <img src="${esc(item.image)}" alt="${esc(item.name)}">
          </div>
          <div class="product-body">
            <span class="product-brand">${esc(item.manufacturer)}</span>
            <h3 class="product-title">${esc(item.name)}</h3>
            <p class="product-desc">${esc(item.description)}</p>
            <div class="product-footer">
              <span class="product-price">${formatPrice(item.price)}</span>
              <button type="button" class="details-btn" data-id="${item.id}">Детальніше</button>
            </div>
          </div>
        </article>
      `);

      $card.hide().appendTo($grid).fadeIn(180);
    });
  }

  function applyFilters() {
    const query = $.trim($searchInput.val()).toLowerCase();
    const brand = $manufacturerSelect.val();
    const minPrice = parseFloat($minPriceInput.val());
    const maxPrice = parseFloat($maxPriceInput.val());
    const sortBy = $sortSelect.val();

    const filtered = $.grep(allProducts, function (item) {
      if (selectedCategory !== "all" && item.category !== selectedCategory) {
        return false;
      }
      if (brand !== "all" && item.manufacturer !== brand) {
        return false;
      }
      if (onlyFavorites && !favorites.has(item.id)) {
        return false;
      }
      if (!isNaN(minPrice) && item.price < minPrice) {
        return false;
      }
      if (!isNaN(maxPrice) && item.price > maxPrice) {
        return false;
      }
      if (query !== "") {
        const haystack = (item.name + " " + item.manufacturer + " " + item.description).toLowerCase();
        if (haystack.indexOf(query) === -1) {
          return false;
        }
      }
      return true;
    });

    filtered.sort(function (a, b) {
      if (sortBy === "name-asc") return a.name.localeCompare(b.name, "uk");
      if (sortBy === "name-desc") return b.name.localeCompare(a.name, "uk");
      if (sortBy === "price-asc") return a.price - b.price;
      if (sortBy === "price-desc") return b.price - a.price;
      return 0;
    });

    renderProducts(filtered);
  }

  function openModal(productId) {
    const product = allProducts.find(function (item) {
      return item.id === productId;
    });
    if (!product) {
      return;
    }

    let specsRows = "";
    $.each(product.specs, function (key, value) {
      specsRows += `<tr><td>${esc(key)}</td><td>${esc(value)}</td></tr>`;
    });

    $modalContent.html(`
      <div class="modal-grid">
        <img src="${esc(product.image)}" alt="${esc(product.name)}">
        <div class="modal-info">
          <span class="product-brand">${esc(product.manufacturer)} / ${esc(product.categoryLabel)}</span>
          <h2>${esc(product.name)}</h2>
          <p>${esc(product.description)}</p>
          <div class="modal-price">${formatPrice(product.price)}</div>
          <table class="specs-table">
            <tbody>${specsRows}</tbody>
          </table>
        </div>
      </div>
    `);

    $modal.addClass("open").hide().fadeIn(160);
  }

  function closeModal() {
    $modal.fadeOut(140, function () {
      $modal.removeClass("open");
    });
  }

  $categoryPills.on("click", ".cat-pill", function () {
    $categoryPills.find(".cat-pill").removeClass("active");
    $(this).addClass("active");
    selectedCategory = $(this).data("category");
    applyFilters();
  });

  $searchInput.on("input", applyFilters);
  $minPriceInput.on("input", applyFilters);
  $maxPriceInput.on("input", applyFilters);
  $manufacturerSelect.on("change", applyFilters);
  $sortSelect.on("change", applyFilters);

  $("#onlyFavsBtn").on("click", function () {
    onlyFavorites = !onlyFavorites;
    $(this).toggleClass("active", onlyFavorites);
    applyFilters();
  });

  $("#resetFiltersBtn").on("click", function () {
    selectedCategory = "all";
    onlyFavorites = false;
    $searchInput.val("");
    $manufacturerSelect.val("all");
    $minPriceInput.val("");
    $maxPriceInput.val("");
    $sortSelect.val("name-asc");
    $("#onlyFavsBtn").removeClass("active");
    $categoryPills.find(".cat-pill").removeClass("active").first().addClass("active");
    applyFilters();
  });

  $grid.on("click", ".fav-btn", function () {
    const id = Number($(this).data("id"));
    if (favorites.has(id)) {
      favorites.delete(id);
    } else {
      favorites.add(id);
    }
    $("#favCount").text(favorites.size);
    applyFilters();
  });

  $grid.on("click", ".details-btn", function () {
    const id = Number($(this).data("id"));
    openModal(id);
  });

  $("#modalCloseBtn").on("click", closeModal);
  $modal.on("click", function (event) {
    if ($(event.target).is($modal)) {
      closeModal();
    }
  });

  $(document).on("keydown", function (event) {
    if (event.key === "Escape" && $modal.hasClass("open")) {
      closeModal();
    }
  });

  $.getJSON("data.json")
    .done(function (data) {
      allProducts = data;
      populateControls(allProducts);
      applyFilters();
      $loadStatus.text("Завантажено з data.json (" + allProducts.length + " записів)");
    })
    .fail(function () {
      $loadStatus.text("Помилка завантаження JSON");
      $grid.html('<div class="empty-state">Не вдалося завантажити data.json. Запустіть сторінку через Live Server.</div>');
    });
});