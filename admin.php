<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

try {
    requireAdmin();
    $pdo = db();

    $productsCount = (int)$pdo->query('SELECT COUNT(*) FROM products')->fetchColumn();
    $categoriesCount = (int)$pdo->query('SELECT COUNT(*) FROM categories')->fetchColumn();
    $ordersCount = (int)$pdo->query('SELECT COUNT(*) FROM orders')->fetchColumn();
    $revenue = (float)$pdo->query(
        "SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE status <> 'cancelled'"
    )->fetchColumn();

    jsonResponse([
        'stats' => [
            'products' => $productsCount,
            'categories' => $categoriesCount,
            'orders' => $ordersCount,
            'revenue' => round($revenue, 2),
        ],
    ]);
} catch (Throwable $e) {
    handleApiException($e);
}
