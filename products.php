<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

function formatProductRow(array $row): array
{
    return [
        'id' => (int)$row['id'],
        'category_id' => (int)$row['category_id'],
        'category_name' => $row['category_name'] ?? '',
        'name' => $row['name'],
        'brand' => $row['brand'],
        'color' => $row['color'] ?? '',
        'price' => (float)$row['price'],
        'old_price' => $row['old_price'] !== null ? (float)$row['old_price'] : null,
        'is_sale' => (bool)$row['is_sale'],
        'stock' => (int)$row['stock'],
        'image' => $row['image'] ?? '',
        'description' => $row['description'] ?? '',
        'created_at' => $row['created_at'] ?? '',
    ];
}

function parseIntList(string $raw): array
{
    if (trim($raw) === '') {
        return [];
    }
    $ids = [];
    foreach (explode(',', $raw) as $part) {
        $val = (int)trim($part);
        if ($val > 0) {
            $ids[] = $val;
        }
    }
    return array_values(array_unique($ids));
}

function parseStringList(string $raw): array
{
    if (trim($raw) === '') {
        return [];
    }
    $values = [];
    foreach (explode(',', $raw) as $part) {
        $val = trim($part);
        if ($val !== '') {
            $values[] = $val;
        }
    }
    return array_values(array_unique($values));
}

try {
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET') {
        if (isset($_GET['id'])) {
            $id = (int)$_GET['id'];
            if ($id <= 0) {
                jsonResponse(['error' => 'Некоректний ID товару.'], 400);
            }

            $stmt = db()->prepare(
                'SELECT p.*, c.name AS category_name
                 FROM products p
                 JOIN categories c ON c.id = p.category_id
                 WHERE p.id = ? LIMIT 1'
            );
            $stmt->execute([$id]);
            $row = $stmt->fetch();
            if (!$row) {
                jsonResponse(['error' => 'Товар не знайдено.'], 404);
            }

            jsonResponse(['product' => formatProductRow($row)]);
        }

        $sql = 'SELECT p.*, c.name AS category_name
                FROM products p
                JOIN categories c ON c.id = p.category_id
                WHERE 1=1';
        $params = [];

        $q = trim((string)($_GET['q'] ?? ''));
        if ($q !== '') {
            $sql .= ' AND (p.name LIKE ? OR p.brand LIKE ? OR p.description LIKE ? OR c.name LIKE ?)';
            $like = '%' . $q . '%';
            array_push($params, $like, $like, $like, $like);
        }

        $categoryIds = parseIntList((string)($_GET['category'] ?? ''));
        if ($categoryIds) {
            $placeholders = implode(',', array_fill(0, count($categoryIds), '?'));
            $sql .= " AND p.category_id IN ($placeholders)";
            array_push($params, ...$categoryIds);
        }

        $brands = parseStringList((string)($_GET['brand'] ?? ''));
        if ($brands) {
            $placeholders = implode(',', array_fill(0, count($brands), '?'));
            $sql .= " AND p.brand IN ($placeholders)";
            array_push($params, ...$brands);
        }

        $colors = parseStringList((string)($_GET['color'] ?? ''));
        if ($colors) {
            $placeholders = implode(',', array_fill(0, count($colors), '?'));
            $sql .= " AND p.color IN ($placeholders)";
            array_push($params, ...$colors);
        }

        if (isset($_GET['min']) && $_GET['min'] !== '' && is_numeric($_GET['min'])) {
            $sql .= ' AND p.price >= ?';
            $params[] = (float)$_GET['min'];
        }

        if (isset($_GET['max']) && $_GET['max'] !== '' && is_numeric($_GET['max'])) {
            $sql .= ' AND p.price <= ?';
            $params[] = (float)$_GET['max'];
        }

        if (!empty($_GET['sale']) && $_GET['sale'] !== '0') {
            $sql .= ' AND p.is_sale = 1';
        }

        $sortMap = [
            'newest' => 'p.id DESC',
            'price-asc' => 'p.price ASC',
            'price-desc' => 'p.price DESC',
            'name-asc' => 'p.name ASC',
        ];
        $sortKey = (string)($_GET['sort'] ?? 'newest');
        $sql .= ' ORDER BY ' . ($sortMap[$sortKey] ?? $sortMap['newest']);

        $stmt = db()->prepare($sql);
        $stmt->execute($params);
        $products = array_map('formatProductRow', $stmt->fetchAll());

        $brandsList = db()->query(
            'SELECT DISTINCT brand FROM products WHERE brand <> "" ORDER BY brand ASC'
        )->fetchAll(PDO::FETCH_COLUMN);

        $colorsList = db()->query(
            'SELECT DISTINCT color FROM products WHERE color IS NOT NULL AND color <> "" ORDER BY color ASC'
        )->fetchAll(PDO::FETCH_COLUMN);

        jsonResponse([
            'products' => $products,
            'facets' => [
                'brands' => $brandsList,
                'colors' => $colorsList,
            ],
        ]);
    }

    requireAdmin();

    if ($method === 'POST' || $method === 'PUT') {
        $data = readJsonInput();
        $id = $method === 'PUT' ? (int)($data['id'] ?? 0) : 0;
        $categoryId = (int)($data['category_id'] ?? 0);
        $name = trim((string)($data['name'] ?? ''));
        $brand = trim((string)($data['brand'] ?? ''));
        $color = trim((string)($data['color'] ?? ''));
        $price = isset($data['price']) && is_numeric($data['price']) ? (float)$data['price'] : -1;
        $isSale = !empty($data['is_sale']) ? 1 : 0;
        $oldPrice = ($isSale && isset($data['old_price']) && $data['old_price'] !== '' && is_numeric($data['old_price']))
            ? (float)$data['old_price']
            : null;
        $stock = isset($data['stock']) && is_numeric($data['stock']) ? max(0, (int)$data['stock']) : 0;
        $image = trim((string)($data['image'] ?? ''));
        $description = trim((string)($data['description'] ?? ''));

        if ($method === 'PUT' && $id <= 0) {
            jsonResponse(['error' => 'Некоректний ID товару.'], 400);
        }
        if ($categoryId <= 0 || $name === '' || $brand === '' || $price < 0) {
            jsonResponse(['error' => 'Перевірте обов\'язкові поля товару.'], 400);
        }

        $catCheck = db()->prepare('SELECT id FROM categories WHERE id = ? LIMIT 1');
        $catCheck->execute([$categoryId]);
        if (!$catCheck->fetch()) {
            jsonResponse(['error' => 'Обрану категорію не знайдено.'], 400);
        }

        if ($method === 'POST') {
            $stmt = db()->prepare(
                'INSERT INTO products (category_id, name, brand, color, price, old_price, is_sale, stock, image, description)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $stmt->execute([
                $categoryId,
                $name,
                $brand,
                $color !== '' ? $color : null,
                $price,
                $oldPrice,
                $isSale,
                $stock,
                $image !== '' ? $image : null,
                $description !== '' ? $description : null,
            ]);
            jsonResponse(['id' => (int)db()->lastInsertId()], 201);
        }

        $stmt = db()->prepare(
            'UPDATE products
             SET category_id = ?, name = ?, brand = ?, color = ?, price = ?, old_price = ?, is_sale = ?, stock = ?, image = ?, description = ?
             WHERE id = ?'
        );
        $stmt->execute([
            $categoryId,
            $name,
            $brand,
            $color !== '' ? $color : null,
            $price,
            $oldPrice,
            $isSale,
            $stock,
            $image !== '' ? $image : null,
            $description !== '' ? $description : null,
            $id,
        ]);

        jsonResponse(['ok' => true, 'id' => $id]);
    }

    if ($method === 'DELETE') {
        $id = (int)($_GET['id'] ?? 0);
        if ($id <= 0) {
            $data = readJsonInput();
            $id = (int)($data['id'] ?? 0);
        }
        if ($id <= 0) {
            jsonResponse(['error' => 'Некоректний ID товару.'], 400);
        }

        $stmt = db()->prepare('DELETE FROM products WHERE id = ?');
        $stmt->execute([$id]);

        if ($stmt->rowCount() === 0) {
            jsonResponse(['error' => 'Товар не знайдено.'], 404);
        }

        jsonResponse(['ok' => true]);
    }

    jsonResponse(['error' => 'Метод не підтримується.'], 405);
} catch (Throwable $e) {
    handleApiException($e);
}
