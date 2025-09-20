<?php
header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Метод не поддерживается']);
    exit;
}

if (!isset($_FILES['file']) || $_FILES['file']['error'] !== UPLOAD_ERR_OK) {
    echo json_encode(['error' => 'Файл не выбран или ошибка загрузки']);
    exit;
}

$file = $_FILES['file'];
$ext = strtolower(pathinfo($file['name'], PATHINFO_EXTENSION));
$errors = [];

if ($ext === 'json') {
    $content = file_get_contents($file['tmp_name']);
    $data = json_decode($content, true);
    if (json_last_error() !== JSON_ERROR_NONE) {
        echo json_encode(['error' => 'Ошибка парсинга JSON']);
        exit;
    }
} elseif ($ext === 'csv') {
    $handle = fopen($file['tmp_name'], 'r');
    $headers = fgetcsv($handle, 1000, ',');
    $data = [];
    $line = 2;
    while (($row = fgetcsv($handle, 1000, ',')) !== FALSE) {
        $item = array_combine($headers, $row);
        $data[] = $item;
        $line++;
    }
    fclose($handle);
} else {
    echo json_encode(['error' => 'Поддерживаются только .csv и .json']);
    exit;
}

$required = ['id', 'name', 'category', 'price', 'stock', 'rating', 'created_at'];

foreach ($data as $index => $item) {
    foreach ($required as $field) {
        if (!isset($item[$field]) || trim($item[$field]) === '') {
            $errors[] = "Строка " . ($index + 2) . ": поле '$field' обязательно";
        }
    }

    if (isset($item['price']) && !is_numeric($item['price'])) {
        $errors[] = "Строка " . ($index + 2) . ": цена должна быть числом";
    }

    if (isset($item['rating']) && (!is_numeric($item['rating']) || $item['rating'] < 0 || $item['rating'] > 5)) {
        $errors[] = "Строка " . ($index + 2) . ": рейтинг от 0 до 5";
    }

    if (isset($item['created_at']) && !strtotime($item['created_at'])) {
        $errors[] = "Строка " . ($index + 2) . ": дата должна быть в формате YYYY-MM-DD";
    }

    if (isset($item['stock']) && !is_numeric($item['stock'])) {
        $errors[] = "Строка " . ($index + 2) . ": stock должен быть числом";
    }
}

if (!empty($errors)) {
    echo json_encode(['errors' => $errors]);
    exit;
}

file_put_contents(__DIR__ . '/products.json', json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));
echo json_encode(['success' => true, 'count' => count($data)]);