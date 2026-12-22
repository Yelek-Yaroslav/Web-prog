<?php
declare(strict_types=1);

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        'httponly' => true,
        'samesite' => 'Lax',
        'path' => '/',
    ]);
    session_start();
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $configPath = dirname(__DIR__, 2) . '/config/database.php';
    $cfg = require $configPath;

    $dsn = sprintf(
        'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
        $cfg['host'],
        $cfg['port'],
        $cfg['database']
    );

    $pdo = new PDO($dsn, $cfg['username'], $cfg['password'], [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    ensureDemoUsers($pdo);
    return $pdo;
}

function ensureDemoUsers(PDO $pdo): void
{
    static $checked = false;
    if ($checked) {
        return;
    }
    $checked = true;

    $count = (int)$pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();
    if ($count > 0) {
        return;
    }

    $stmt = $pdo->prepare(
        'INSERT INTO users (full_name, login, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        'Адміністратор Штрих',
        'admin',
        'admin@shtrykh.ua',
        '+380501234567',
        password_hash('admin', PASSWORD_DEFAULT),
        'admin',
    ]);
    $stmt->execute([
        'Іван Петренко',
        'user',
        'user@shtrykh.ua',
        '+380997654321',
        password_hash('user', PASSWORD_DEFAULT),
        'user',
    ]);
}

function jsonResponse(mixed $data, int $status = 200): never
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit;
}

function readJsonInput(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return $_POST ?: [];
    }
    $decoded = json_decode($raw, true);
    if (!is_array($decoded)) {
        jsonResponse(['error' => 'Некоректний формат JSON.'], 400);
    }
    return $decoded;
}

function currentUser(): ?array
{
    if (empty($_SESSION['user_id'])) {
        return null;
    }
    $stmt = db()->prepare(
        'SELECT id, full_name, login, email, phone, role, created_at FROM users WHERE id = ?'
    );
    $stmt->execute([(int)$_SESSION['user_id']]);
    $user = $stmt->fetch();
    if (!$user) {
        unset($_SESSION['user_id']);
        return null;
    }
    return $user;
}

function requireAuth(): array
{
    $user = currentUser();
    if (!$user) {
        jsonResponse(['error' => 'Потрібна авторизація.'], 401);
    }
    return $user;
}

function requireAdmin(): array
{
    $user = requireAuth();
    if ($user['role'] !== 'admin') {
        jsonResponse(['error' => 'Доступ дозволено лише адміністратору.'], 403);
    }
    return $user;
}

function handleApiException(Throwable $e): never
{
    error_log((string)$e);
    if ($e instanceof PDOException) {
        jsonResponse(['error' => 'Помилка бази даних. Перевірте підключення до MySQL.'], 500);
    }
    jsonResponse(['error' => 'Внутрішня помилка сервера.'], 500);
}
