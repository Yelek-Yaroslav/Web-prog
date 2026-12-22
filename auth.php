<?php
declare(strict_types=1);

require __DIR__ . '/bootstrap.php';

try {
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $action = (string)($_GET['action'] ?? '');

    if ($method === 'GET' && ($action === '' || $action === 'me')) {
        jsonResponse(['user' => currentUser()]);
    }

    if ($method === 'POST' && $action === 'login') {
        $data = readJsonInput();
        $identity = trim((string)($data['username'] ?? ''));
        $password = (string)($data['password'] ?? '');

        if ($identity === '' || $password === '') {
            jsonResponse(['error' => 'Введіть логін/email та пароль.'], 400);
        }

        $stmt = db()->prepare(
            'SELECT id, full_name, login, email, phone, password_hash, role, created_at
             FROM users WHERE login = ? OR email = ? LIMIT 1'
        );
        $stmt->execute([$identity, $identity]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash'])) {
            jsonResponse(['error' => 'Невірний логін або пароль.'], 401);
        }

        session_regenerate_id(true);
        $_SESSION['user_id'] = (int)$user['id'];
        unset($user['password_hash']);

        jsonResponse(['user' => $user]);
    }

    if ($method === 'POST' && $action === 'register') {
        $data = readJsonInput();
        $fullName = trim((string)($data['full_name'] ?? ''));
        $login = trim((string)($data['login'] ?? ''));
        $email = trim((string)($data['email'] ?? ''));
        $phone = trim((string)($data['phone'] ?? ''));
        $password = (string)($data['password'] ?? '');
        $confirm = (string)($data['confirm'] ?? '');

        if ($fullName === '' || $login === '' || $email === '') {
            jsonResponse(['error' => 'Заповніть ім\'я, логін та email.'], 400);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            jsonResponse(['error' => 'Введіть коректний email.'], 400);
        }
        if (mb_strlen($password) < 4) {
            jsonResponse(['error' => 'Пароль має містити щонайменше 4 символи.'], 400);
        }
        if ($password !== $confirm) {
            jsonResponse(['error' => 'Паролі не збігаються.'], 400);
        }

        $check = db()->prepare('SELECT id FROM users WHERE login = ? OR email = ? LIMIT 1');
        $check->execute([$login, $email]);
        if ($check->fetch()) {
            jsonResponse(['error' => 'Користувач із таким логіном або email уже існує.'], 409);
        }

        $stmt = db()->prepare(
            'INSERT INTO users (full_name, login, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $fullName,
            $login,
            $email,
            $phone !== '' ? $phone : null,
            password_hash($password, PASSWORD_DEFAULT),
            'user',
        ]);

        $userId = (int)db()->lastInsertId();
        session_regenerate_id(true);
        $_SESSION['user_id'] = $userId;

        jsonResponse([
            'user' => [
                'id' => $userId,
                'full_name' => $fullName,
                'login' => $login,
                'email' => $email,
                'phone' => $phone !== '' ? $phone : null,
                'role' => 'user',
            ],
        ], 201);
    }

    if ($method === 'POST' && $action === 'logout') {
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 3600, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
        }
        session_destroy();
        jsonResponse(['ok' => true]);
    }

    jsonResponse(['error' => 'Невідома дія або метод.'], 404);
} catch (Throwable $e) {
    handleApiException($e);
}
