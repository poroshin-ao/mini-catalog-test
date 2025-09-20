<?php
header('Content-Type: application/json; charset=utf-8');

$products = json_decode(file_get_contents(__DIR__ . '/products.json'), true);

if (!$products) {
    echo json_encode(['error' => 'Нет данных']);
    exit;
}

$categories = [];
$totalInStock = 0;

foreach ($products as $p) {
    $cat = $p['category'];
    if (!isset($categories[$cat])) {
        $categories[$cat] = [
            'count' => 0,
            'prices' => [],
            'in_stock_count' => 0
        ];
    }
    $categories[$cat]['count']++;
    $categories[$cat]['prices'][] = $p['price'];
    if ($p['stock'] > 0) {
        $categories[$cat]['in_stock_count']++;
        $totalInStock++;
    }
}

$result = [
    'by_category' => [],
    'overall_in_stock_percent' => round(($totalInStock / count($products)) * 100, 1)
];

foreach ($categories as $cat => $data) {
    sort($data['prices']);
    $count = count($data['prices']);
    $mid = floor($count / 2);
    $median = $count % 2 !== 0 ? $data['prices'][$mid] : ($data['prices'][$mid - 1] + $data['prices'][$mid]) / 2;
    $avg = array_sum($data['prices']) / $count;
    $inStockPercent = round(($data['in_stock_count'] / $data['count']) * 100, 1);

    $result['by_category'][$cat] = [
        'count' => $data['count'],
        'median_price' => $median,
        'avg_price' => $avg,
        'in_stock_percent' => $inStockPercent
    ];
}

echo json_encode($result, JSON_UNESCAPED_UNICODE);