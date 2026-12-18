<?php
date_default_timezone_set('Europe/Kyiv');
$users = [];

$fullname = htmlspecialchars(trim($_POST['fullname'] ?? ''));
$email    = htmlspecialchars(trim($_POST['email'] ?? ''));
$phone    = htmlspecialchars(trim($_POST['phone'] ?? ''));
$password = $_POST['password'] ?? '';

$users[] = [
  'fullname'   => $fullname,
  'email'      => $email,
  'phone'      => $phone,
  'password'   => str_repeat('*', strlen($password)),
  'created_at' => date('d.m.Y H:i:s')
];
?>
<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <title>Штрих — Результат реєстрації</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header class="site-header">
    <div class="header-inner">
      <a href="register.html" class="logo"><span>Ш</span>трих</a>
      <nav class="nav-links">
        <a href="register.html" class="active">Реєстрація</a>
        <a href="login.html">Авторизація</a>
        <a href="add_product.html">Додати товар</a>
      </nav>
    </div>
  </header>

  <main class="container">
    <div class="card">
      <span class="eyebrow">Результат обробки</span>
      <h1>Користувача зареєстровано</h1>

      <div class="result-box">
        <p><strong>П. І. Б.:</strong> <?= $fullname ?></p>
        <p><strong>Email:</strong> <?= $email ?></p>
        <p><strong>Телефон:</strong> <?= $phone ?></p>
        <p><strong>Час реєстрації:</strong> <?= $users[0]['created_at'] ?></p>
      </div>

      <p><strong>Збережений PHP-масив <code>$users</code>:</strong></p>
      <pre class="array-dump"><?php print_r($users); ?></pre>

      <a href="register.html" class="btn btn-secondary">← Назад до реєстрації</a>
    </div>
  </main>
</body>
</html>