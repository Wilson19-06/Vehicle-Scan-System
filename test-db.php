<?php
// 简单的数据库连接测试
echo "<h1>Database Connection Test</h1>";

// 测试不同的数据库配置
$configs = [
    ['host' => 'localhost', 'user' => 'root', 'pass' => '', 'db' => 'vehicle_security_system'],
    ['host' => '127.0.0.1', 'user' => 'root', 'pass' => '', 'db' => 'vehicle_security_system'],
    ['host' => 'localhost', 'user' => 'root', 'pass' => 'root', 'db' => 'vehicle_security_system'],
];

foreach ($configs as $i => $config) {
    echo "<h3>Test " . ($i + 1) . ": {$config['host']} / {$config['user']} / " . ($config['pass'] ? '***' : 'empty') . " / {$config['db']}</h3>";
    
    try {
        // 先测试连接MySQL服务器
        $pdo = new PDO("mysql:host={$config['host']}", $config['user'], $config['pass']);
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        echo "<p style='color: green;'>✓ MySQL server connection successful</p>";
        
        // 检查数据库是否存在
        $stmt = $pdo->query("SHOW DATABASES LIKE '{$config['db']}'");
        if ($stmt->rowCount() > 0) {
            echo "<p style='color: green;'>✓ Database '{$config['db']}' exists</p>";
            
            // 测试连接数据库
            $pdo = new PDO("mysql:host={$config['host']};dbname={$config['db']}", $config['user'], $config['pass']);
            $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            echo "<p style='color: green;'>✓ Database connection successful</p>";
            
            // 检查表
            $stmt = $pdo->query("SHOW TABLES");
            $tables = $stmt->fetchAll(PDO::FETCH_COLUMN);
            echo "<p style='color: blue;'>ℹ Found tables: " . implode(', ', $tables) . "</p>";
            
            break; // 找到可用的配置就停止
            
        } else {
            echo "<p style='color: orange;'>⚠ Database '{$config['db']}' does not exist</p>";
        }
        
    } catch (PDOException $e) {
        echo "<p style='color: red;'>✗ Connection failed: " . $e->getMessage() . "</p>";
    }
}

echo "<h2>Next Steps</h2>";
echo "<ol>";
echo "<li>If no connection worked, please check your XAMPP MySQL service is running</li>";
echo "<li>If MySQL is running but database doesn't exist, run <a href='init-database.php'>init-database.php</a></li>";
echo "<li>If everything works, go to <a href='api-test.php'>api-test.php</a> to test the API</li>";
echo "</ol>";
?>
