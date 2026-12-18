<?php
date_default_timezone_set('Europe/Kyiv');
$logins = [];

$email    = htmlspecialchars(trim($_POST['email'] ?? ''));
$password = $_POST['password'] ?? '';

$logins[] = [
  'email'     => $email,
  'password'  => str_repeat('*', strlen($password)),
  'logged_at' => date('d.m.Y H:i:s'),
  'status'    => ($email !== '' && $password !== '') ? 'Успішний вхід' : 'Помилка входу'
];
?>
<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <title>Штрих — Результат авторизації</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header class="site-header">
    <div class="header-inner">
      <a href="register.html" class="logo"><span>Ш</span>трих</a>
      <nav class="nav-links">
        <a href="register.html">Реєстрація</a>
        <a href="login.html" class="active">Авторизація</a>
        <a href="add_product.html">Додати товар</a>
      </nav>
    </div>
  </header>

  <main class="container">
    <div class="card">
      <span class="eyebrow">Результат обробки</span>
      <h1>Авторизація виконана</h1>

      <div class="result-box">
        <p><strong>Логін / Email:</strong> <?= $email ?></p>
        <p><strong>Статус:</strong> <?= $logins[0]['status'] ?></p>
        <p><strong>Час входу:</strong> <?= $logins[0]['logged_at'] ?></p>
      </div>

      <p><strong>Збережений PHP-масив <code>$logins</code>:</strong></p>
      <pre class="array-dump"><?php print_r($logins); ?></pre>

      <a href="login.html" class="btn btn-secondary">← Назад до входу</a>
    </div>
  </main>
</body>
</html>