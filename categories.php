<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

try {
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET') {
        $rows = db()->query(
            'SELECT c.id, c.name, COUNT(p.id) AS product_count
             FROM categories c
             LEFT JOIN products p ON p.category_id = c.id
             GROUP BY c.id, c.name
             ORDER BY c.id ASC'
        )->fetchAll();

        foreach ($rows as &$row) {
            $row['id'] = (int)$row['id'];
            $row['product_count'] = (int)$row['product_count'];
        }

        jsonResponse(['categories' => $rows]);
    }

    requireAdmin();

    if ($method === 'POST') {
        $data = readJsonInput();
        $name = trim((string)($data['name'] ?? ''));

        if ($name === '' || mb_strlen($name) > 100) {
            jsonResponse(['error' => 'Вкажіть коректну назву категорії (до 100 символів).'], 400);
        }

        $check = db()->prepare('SELECT id FROM categories WHERE name = ? LIMIT 1');
        $check->execute([$name]);
        if ($check->fetch()) {
            jsonResponse(['error' => 'Така категорія вже існує.'], 409);
        }

        $stmt = db()->prepare('INSERT INTO categories (name) VALUES (?)');
        $stmt->execute([$name]);

        jsonResponse(['id' => (int)db()->lastInsertId(), 'name' => $name], 201);
    }

    if ($method === 'PUT') {
        $data = readJsonInput();
        $id = (int)($data['id'] ?? 0);
        $name = trim((string)($data['name'] ?? ''));

        if ($id <= 0 || $name === '' || mb_strlen($name) > 100) {
            jsonResponse(['error' => 'Некоректні дані категорії.'], 400);
        }

        $check = db()->prepare('SELECT id FROM categories WHERE name = ? AND id <> ? LIMIT 1');
        $check->execute([$name, $id]);
        if ($check->fetch()) {
            jsonResponse(['error' => 'Категорія з такою назвою вже існує.'], 409);
        }

        $stmt = db()->prepare('UPDATE categories SET name = ? WHERE id = ?');
        $stmt->execute([$name, $id]);

        jsonResponse(['id' => $id, 'name' => $name]);
    }

    if ($method === 'DELETE') {
        $id = (int)($_GET['id'] ?? 0);
        if ($id <= 0) {
            $data = readJsonInput();
            $id = (int)($data['id'] ?? 0);
        }
        if ($id <= 0) {
            jsonResponse(['error' => 'Некоректний ID категорії.'], 400);
        }

        $countStmt = db()->prepare('SELECT COUNT(*) FROM products WHERE category_id = ?');
        $countStmt->execute([$id]);
        if ((int)$countStmt->fetchColumn() > 0) {
            jsonResponse(['error' => 'Спочатку видаліть або перемістіть товари цієї категорії.'], 409);
        }

        $stmt = db()->prepare('DELETE FROM categories WHERE id = ?');
        $stmt->execute([$id]);

        if ($stmt->rowCount() === 0) {
            jsonResponse(['error' => 'Категорію не знайдено.'], 404);
        }

        jsonResponse(['ok' => true]);
    }

    jsonResponse(['error' => 'Метод не підтримується.'], 405);
} catch (Throwable $e) {
    handleApiException($e);
}
