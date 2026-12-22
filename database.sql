CREATE DATABASE IF NOT EXISTS shtrykh_store
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE shtrykh_store;

CREATE TABLE IF NOT EXISTS users (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(120) NOT NULL,
    login VARCHAR(60) NOT NULL UNIQUE,
    email VARCHAR(160) NOT NULL UNIQUE,
    phone VARCHAR(40) NULL,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('user', 'admin') NOT NULL DEFAULT 'user',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS categories (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS products (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    category_id INT UNSIGNED NOT NULL,
    name VARCHAR(180) NOT NULL,
    brand VARCHAR(80) NOT NULL,
    color VARCHAR(60) NULL,
    price DECIMAL(10, 2) NOT NULL,
    old_price DECIMAL(10, 2) NULL,
    is_sale TINYINT(1) NOT NULL DEFAULT 0,
    stock INT UNSIGNED NOT NULL DEFAULT 0,
    image VARCHAR(255) NULL,
    description TEXT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    KEY idx_products_category (category_id),
    KEY idx_products_brand (brand),
    KEY idx_products_price (price),
    KEY idx_products_sale (is_sale),
    CONSTRAINT fk_products_category
        FOREIGN KEY (category_id) REFERENCES categories(id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_products_price CHECK (price >= 0)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS orders (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    user_id INT UNSIGNED NULL,
    customer_name VARCHAR(120) NOT NULL,
    customer_phone VARCHAR(40) NOT NULL,
    delivery_address TEXT NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    status ENUM('new', 'processing', 'completed', 'cancelled') NOT NULL DEFAULT 'new',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    KEY idx_orders_user (user_id),
    KEY idx_orders_status (status),
    CONSTRAINT fk_orders_user
        FOREIGN KEY (user_id) REFERENCES users(id)
        ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS order_items (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    order_id INT UNSIGNED NOT NULL,
    product_id INT UNSIGNED NULL,
    product_name VARCHAR(180) NOT NULL,
    unit_price DECIMAL(10, 2) NOT NULL,
    quantity INT UNSIGNED NOT NULL,
    KEY idx_order_items_order (order_id),
    CONSTRAINT fk_order_items_order
        FOREIGN KEY (order_id) REFERENCES orders(id)
        ON DELETE CASCADE,
    CONSTRAINT fk_order_items_product
        FOREIGN KEY (product_id) REFERENCES products(id)
        ON DELETE SET NULL,
    CONSTRAINT chk_order_items_qty CHECK (quantity > 0)
) ENGINE=InnoDB;

INSERT IGNORE INTO categories (id, name) VALUES
    (1, 'Письмове приладдя'),
    (2, 'Маркери та виділювачі'),
    (3, 'Папір та блокноти'),
    (4, 'Творчість та малювання'),
    (5, 'Офісне приладдя'),
    (6, 'Папки та архівація');

INSERT IGNORE INTO products (id, category_id, name, brand, color, price, old_price, is_sale, stock, image, description) VALUES
    (1, 1, 'Ручка гелева Pilot G-2 0.5 мм', 'Pilot', 'Синій', 78.00, 92.00, 1, 45, 'img/pen.svg', 'Зручна гелева ручка з гумовим грипом та м''якою лінією письма 0.5 мм.'),
    (2, 1, 'Ручка кулькова Axent Autograph 0.7 мм', 'Axent', 'Чорний', 32.00, NULL, 0, 80, 'img/pen.svg', 'Легка кулькова ручка з документальним чорнилом та прозорим корпусом.'),
    (3, 2, 'Текстовиділювач Stabilo Boss Original', 'Stabilo', 'Жовтий', 54.00, NULL, 0, 60, 'img/highlighter.svg', 'Класичний флуоресцентний маркер зі скошеним наконечником 2–5 мм.'),
    (4, 2, 'Набір маркерів Stabilo Swing Cool 4 шт.', 'Stabilo', 'Різнокольоровий', 189.00, 220.00, 1, 22, 'img/markers.svg', 'Тонкі пастельні текстовиділювачі для конспектів та планування.'),
    (5, 3, 'Папір офісний Mondi Maestro Standard A4', 'Mondi', 'Білий', 245.00, 280.00, 1, 30, 'img/paper.svg', 'Пачка 500 аркушів формату A4, щільність 80 г/м², клас C.'),
    (6, 3, 'Блокнот Axent Partner Soft A5', 'Axent', 'Чорний', 185.00, NULL, 0, 18, 'img/notebook.svg', 'Тверда обкладинка зі штучної шкіри, 96 аркушів у клітинку, кремовий папір.'),
    (7, 4, 'Олівці кольорові Marco Raffine 24 кольори', 'Marco', 'Різнокольоровий', 320.00, 375.00, 1, 14, 'img/pencils.svg', 'Професійні кольорові олівці з м''яким грифелем у металевому пеналі.'),
    (8, 4, 'Скетч-маркери Touch Twin 12 шт.', 'Touch', 'Різнокольоровий', 590.00, NULL, 0, 9, 'img/markers.svg', 'Двосторонні спиртові маркери для ілюстрацій та дизайну.'),
    (9, 5, 'Степлер Buromax №10 металевий', 'Buromax', 'Синій', 115.00, NULL, 0, 27, 'img/stapler.svg', 'Надійний металевий степлер, зшиває до 15 аркушів стандартного паперу.'),
    (10, 5, 'Набір стікерів для нотаток Buromax', 'Buromax', 'Жовтий', 46.00, NULL, 0, 52, 'img/notes.svg', 'Клейкі закладки та блок 75x75 мм для швидких нагадувань.'),
    (11, 6, 'Папка-реєстратор Buromax A4 75 мм', 'Buromax', 'Сірий', 98.00, 118.00, 1, 35, 'img/folder.svg', 'Двостороннє поліпропіленове покриття та арочний механізм для документів A4.'),
    (12, 6, 'Папка з файлами Axent A4 40 файлів', 'Axent', 'Синій', 124.00, NULL, 0, 40, 'img/folder.svg', 'Щільна пластикова обкладинка для систематизації навчальних та офісних документів.');
