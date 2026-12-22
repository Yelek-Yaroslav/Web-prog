<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

function loadOrderItems(PDO $pdo, array $orderIds): array
{
    if (!$orderIds) {
        return [];
    }
    $placeholders = implode(',', array_fill(0, count($orderIds), '?'));
    $stmt = $pdo->prepare(
        "SELECT order_id, product_id, product_name, unit_price, quantity
         FROM order_items
         WHERE order_id IN ($placeholders)
         ORDER BY id ASC"
    );
    $stmt->execute($orderIds);

    $grouped = [];
    foreach ($stmt->fetchAll() as $row) {
        $oid = (int)$row['order_id'];
        $grouped[$oid][] = [
            'product_id' => $row['product_id'] !== null ? (int)$row['product_id'] : null,
            'product_name' => $row['product_name'],
            'unit_price' => (float)$row['unit_price'],
            'quantity' => (int)$row['quantity'],
        ];
    }
    return $grouped;
}

try {
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $pdo = db();

    if ($method === 'GET') {
        $user = requireAuth();
        $scope = (string)($_GET['scope'] ?? '');

        if ($scope === 'all') {
            requireAdmin();
            $rows = $pdo->query('SELECT * FROM orders ORDER BY id DESC')->fetchAll();
        } else {
            $stmt = $pdo->prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC');
            $stmt->execute([(int)$user['id']]);
            $rows = $stmt->fetchAll();
        }

        $ids = array_map(static fn(array $r): int => (int)$r['id'], $rows);
        $itemsByOrder = loadOrderItems($pdo, $ids);

        $orders = array_map(static function (array $row) use ($itemsByOrder): array {
            $oid = (int)$row['id'];
            return [
                'id' => $oid,
                'user_id' => $row['user_id'] !== null ? (int)$row['user_id'] : null,
                'customer_name' => $row['customer_name'],
                'customer_phone' => $row['customer_phone'],
                'delivery_address' => $row['delivery_address'],
                'total_amount' => (float)$row['total_amount'],
                'status' => $row['status'],
                'created_at' => $row['created_at'],
                'items' => $itemsByOrder[$oid] ?? [],
            ];
        }, $rows);

        jsonResponse(['orders' => $orders]);
    }

    if ($method === 'POST') {
        $data = readJsonInput();
        $customerName = trim((string)($data['customer_name'] ?? ''));
        $customerPhone = trim((string)($data['customer_phone'] ?? ''));
        $deliveryAddress = trim((string)($data['delivery_address'] ?? ''));
        $cartItems = $data['items'] ?? [];

        if ($customerName === '' || $customerPhone === '' || $deliveryAddress === '') {
            jsonResponse(['error' => 'Заповніть ім\'я, телефон та адресу доставки.'], 400);
        }
        if (!is_array($cartItems) || !count($cartItems)) {
            jsonResponse(['error' => 'Кошик порожній.'], 400);
        }

        $user = currentUser();
        $pdo->beginTransaction();

        try {
            $total = 0.0;
            $preparedItems = [];

            $prodStmt = $pdo->prepare('SELECT id, name, price, stock FROM products WHERE id = ? FOR UPDATE');
            $stockStmt = $pdo->prepare('UPDATE products SET stock = stock - ? WHERE id = ?');

            foreach ($cartItems as $item) {
                $pid = (int)($item['id'] ?? 0);
                $qty = (int)($item['quantity'] ?? 0);

                if ($pid <= 0 || $qty <= 0) {
                    throw new RuntimeException('Некоректна позиція у кошику.');
                }

                $prodStmt->execute([$pid]);
                $product = $prodStmt->fetch();

                if (!$product) {
                    throw new RuntimeException('Один із товарів у кошику не знайдено.');
                }
                if ((int)$product['stock'] < $qty) {
                    throw new RuntimeException('Недостатньо на складі: ' . $product['name']);
                }

                $unitPrice = (float)$product['price'];
                $total += $unitPrice * $qty;
                $preparedItems[] = [
                    'product_id' => (int)$product['id'],
                    'product_name' => $product['name'],
                    'unit_price' => $unitPrice,
                    'quantity' => $qty,
                ];

                $stockStmt->execute([$qty, $pid]);
            }

            $orderStmt = $pdo->prepare(
                'INSERT INTO orders (user_id, customer_name, customer_phone, delivery_address, total_amount, status)
                 VALUES (?, ?, ?, ?, ?, ?)'
            );
            $orderStmt->execute([
                $user ? (int)$user['id'] : null,
                $customerName,
                $customerPhone,
                $deliveryAddress,
                round($total, 2),
                'new',
            ]);
            $orderId = (int)$pdo->lastInsertId();

            $itemStmt = $pdo->prepare(
                'INSERT INTO order_items (order_id, product_id, product_name, unit_price, quantity)
                 VALUES (?, ?, ?, ?, ?)'
            );
            foreach ($preparedItems as $pi) {
                $itemStmt->execute([
                    $orderId,
                    $pi['product_id'],
                    $pi['product_name'],
                    $pi['unit_price'],
                    $pi['quantity'],
                ]);
            }

            $pdo->commit();

            jsonResponse([
                'order' => [
                    'id' => $orderId,
                    'total_amount' => round($total, 2),
                    'status' => 'new',
                ],
            ], 201);
        } catch (RuntimeException $e) {
            $pdo->rollBack();
            jsonResponse(['error' => $e->getMessage()], 400);
        } catch (Throwable $e) {
            $pdo->rollBack();
            throw $e;
        }
    }

    if ($method === 'PATCH' || $method === 'PUT') {
        requireAdmin();
        $data = readJsonInput();
        $id = (int)($data['id'] ?? 0);
        $status = (string)($data['status'] ?? '');
        $allowed = ['new', 'processing', 'completed', 'cancelled'];

        if ($id <= 0 || !in_array($status, $allowed, true)) {
            jsonResponse(['error' => 'Некоректний ID замовлення або статус.'], 400);
        }

        $stmt = $pdo->prepare('UPDATE orders SET status = ? WHERE id = ?');
        $stmt->execute([$status, $id]);

        jsonResponse(['ok' => true, 'id' => $id, 'status' => $status]);
    }

    jsonResponse(['error' => 'Метод не підтримується.'], 405);
} catch (Throwable $e) {
    handleApiException($e);
}
