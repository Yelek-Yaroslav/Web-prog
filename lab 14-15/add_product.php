<?php
date_default_timezone_set('Europe/Kyiv');
$products = [];

$name        = htmlspecialchars(trim($_POST['name'] ?? ''));
$category    = htmlspecialchars(trim($_POST['category'] ?? ''));
$brand       = htmlspecialchars(trim($_POST['brand'] ?? ''));
$price       = floatval($_POST['price'] ?? 0);
$stock       = intval($_POST['stock'] ?? 0);
$description = htmlspecialchars(trim($_POST['description'] ?? ''));

$products[] = [
  'name'        => $name,
  'category'    => $category,
  'brand'       => $brand,
  'price'       => $price,
  'stock'       => $stock,
  'description' => $description,
  'added_at'    => date('d.m.Y H:i:s')
];
?>
<!DOCTYPE html>
<html lang="uk">
<head>
  <meta charset="UTF-8">
  <title>Штрих — Товар додано</title>
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <header class="site-header">
    <div class="header-inner">
      <a href="register.html" class="logo"><span>Ш</span>трих</a>
      <nav class="nav-links">
        <a href="register.html">Реєстрація</a>
        <a href="login.html">Авторизація</a>
        <a href="add_product.html" class="active">Додати товар</a>
      </nav>
    </div>
  </header>

  <main class="container">
    <div class="card">
      <span class="eyebrow">Результат обробки</span>
      <h1>Товар успішно додано у каталог</h1>

      <div class="result-box">
        <p><strong>Назва:</strong> <?= $name ?></p>
        <p><strong>Категорія:</strong> <?= $category ?></p>
        <p><strong>Бренд:</strong> <?= $brand ?></p>
        <p><strong>Ціна:</strong> <?= number_format($price, 2, '.', ' ') ?> грн</p>
        <p><strong>На складі:</strong> <?= $stock ?> шт.</p>
        <p><strong>Опис:</strong> <?= $description ?></p>
        <p><strong>Час додавання:</strong> <?= $products[0]['added_at'] ?></p>
      </div>

      <p><strong>Збережений PHP-масив <code>$products</code>:</strong></p>
      <pre class="array-dump"><?php print_r($products); ?></pre>

      <a href="add_product.html" class="btn btn-secondary">← Додати ще товар</a>
    </div>
  </main>
</body>
</html>