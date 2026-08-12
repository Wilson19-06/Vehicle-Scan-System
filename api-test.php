<?php
// 简单的API测试文件
echo "<h1>API Test</h1>";

// 测试数据库连接
require_once 'config.php';

try {
    $pdo = new PDO("mysql:host=" . DB_HOST . ";dbname=" . DB_NAME, DB_USER, DB_PASS);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "<p style='color: green;'>✓ Database connection successful</p>";
    
    // 测试表是否存在
    $stmt = $pdo->query("SHOW TABLES LIKE 'vehicle_owners'");
    if ($stmt->rowCount() > 0) {
        echo "<p style='color: green;'>✓ vehicle_owners table exists</p>";
        
        // 测试查询
        $stmt = $pdo->query("SELECT COUNT(*) as count FROM vehicle_owners");
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        echo "<p style='color: blue;'>ℹ Found {$result['count']} owner records</p>";
    } else {
        echo "<p style='color: red;'>✗ vehicle_owners table not found</p>";
    }
    
    $stmt = $pdo->query("SHOW TABLES LIKE 'access_logs'");
    if ($stmt->rowCount() > 0) {
        echo "<p style='color: green;'>✓ access_logs table exists</p>";
    } else {
        echo "<p style='color: red;'>✗ access_logs table not found</p>";
    }
    
} catch (PDOException $e) {
    echo "<p style='color: red;'>✗ Database connection failed: " . $e->getMessage() . "</p>";
}

// 测试API调用
echo "<h2>API Test</h2>";

// 测试getAllOwners
echo "<h3>Testing getAllOwners</h3>";
$url = "http://" . $_SERVER['HTTP_HOST'] . dirname($_SERVER['REQUEST_URI']) . "/api.php?action=getAllOwners";
echo "<p>URL: <a href='$url' target='_blank'>$url</a></p>";

$context = stream_context_create([
    'http' => [
        'method' => 'GET',
        'header' => 'Content-Type: application/json'
    ]
]);

$response = file_get_contents($url, false, $context);
if ($response !== false) {
    echo "<p style='color: green;'>✓ API Response:</p>";
    echo "<pre style='background: #f5f5f5; padding: 10px; border-radius: 5px;'>" . htmlspecialchars($response) . "</pre>";
} else {
    echo "<p style='color: red;'>✗ API call failed</p>";
}

// 显示可用的API actions
echo "<h3>Available API Actions</h3>";
echo "<ul>";
echo "<li>GET api.php?action=getAllOwners</li>";
echo "<li>GET api.php?action=getOwnerInfo&code=OWNER_CODE</li>";
echo "<li>POST api.php?action=createOwner</li>";
echo "<li>POST api.php?action=scanOwner</li>";
echo "<li>PUT api.php?action=updateOwner</li>";
echo "<li>DELETE api.php?action=deleteOwner</li>";
echo "</ul>";
?>
