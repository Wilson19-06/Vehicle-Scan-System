<?php
// 数据库初始化脚本
echo "<h1>Database Initialization</h1>";

// 数据库配置
$host = 'localhost';
$username = 'root';
$password = '';
$database = 'vehicle_security_system';

try {
    // 连接到MySQL服务器（不指定数据库）
    $pdo = new PDO("mysql:host=$host", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "<p style='color: green;'>✓ Connected to MySQL server</p>";
    
    // 创建数据库
    $pdo->exec("CREATE DATABASE IF NOT EXISTS `$database` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    echo "<p style='color: green;'>✓ Database '$database' created or already exists</p>";
    
    // 选择数据库
    $pdo->exec("USE `$database`");
    echo "<p style='color: green;'>✓ Using database '$database'</p>";
    
    // 创建车主信息表
    $createVehicleOwnersTable = "
    CREATE TABLE IF NOT EXISTS `vehicle_owners` (
        `id` int(11) NOT NULL AUTO_INCREMENT,
        `owner_code` varchar(50) NOT NULL,
        `name` varchar(100) NOT NULL,
        `phone` varchar(20) NOT NULL,
        `id_card` varchar(20) NOT NULL,
        `address` text,
        `license_plate` varchar(20) NOT NULL,
        `vehicle_type` varchar(50) DEFAULT NULL,
        `vehicle_color` varchar(20) DEFAULT NULL,
        `vehicle_brand` varchar(50) DEFAULT NULL,
        `vehicle_model` varchar(50) DEFAULT NULL,
        `registration_date` date DEFAULT NULL,
        `status` enum('active','inactive','suspended') DEFAULT 'active',
        `notes` text,
        `created_at` datetime DEFAULT CURRENT_TIMESTAMP,
        `updated_at` datetime DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        `last_visit` datetime DEFAULT NULL,
        PRIMARY KEY (`id`),
        UNIQUE KEY `owner_code` (`owner_code`),
        UNIQUE KEY `license_plate` (`license_plate`),
        KEY `idx_name` (`name`),
        KEY `idx_phone` (`phone`),
        KEY `idx_status` (`status`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ";
    
    $pdo->exec($createVehicleOwnersTable);
    echo "<p style='color: green;'>✓ Table 'vehicle_owners' created or already exists</p>";
    
    // 创建访问日志表
    $createAccessLogsTable = "
    CREATE TABLE IF NOT EXISTS `access_logs` (
        `id` int(11) NOT NULL AUTO_INCREMENT,
        `owner_code` varchar(50) NOT NULL,
        `access_time` datetime DEFAULT CURRENT_TIMESTAMP,
        `access_type` enum('scan','manual') NOT NULL,
        `ip_address` varchar(45) DEFAULT NULL,
        `user_agent` text,
        PRIMARY KEY (`id`),
        KEY `idx_owner_code` (`owner_code`),
        KEY `idx_access_time` (`access_time`),
        KEY `idx_access_type` (`access_type`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ";
    
    $pdo->exec($createAccessLogsTable);
    echo "<p style='color: green;'>✓ Table 'access_logs' created or already exists</p>";
    
    // 插入一些测试数据（马来西亚格式）
    $testData = [
        [
            'owner_code' => 'OWNER001',
            'name' => 'Ahmad bin Ali',
            'phone' => '012-3456789',
            'id_card' => '901234-12-1234',
            'address' => '123 Jalan Ampang, Kuala Lumpur',
            'license_plate' => 'ABC1234',
            'vehicle_type' => 'Sedan',
            'vehicle_color' => 'White',
            'vehicle_brand' => 'Toyota',
            'vehicle_model' => 'Camry',
            'registration_date' => '2023-01-15',
            'status' => 'active'
        ],
        [
            'owner_code' => 'OWNER002',
            'name' => 'Siti binti Rahman',
            'phone' => '013-4567890',
            'id_card' => '902345-23-2345',
            'address' => '456 Jalan Bukit Bintang, Kuala Lumpur',
            'license_plate' => 'DEF5678',
            'vehicle_type' => 'SUV',
            'vehicle_color' => 'Black',
            'vehicle_brand' => 'BMW',
            'vehicle_model' => 'X5',
            'registration_date' => '2023-03-20',
            'status' => 'active'
        ],
        [
            'owner_code' => 'OWNER003',
            'name' => 'Muhammad bin Hassan',
            'phone' => '014-5678901',
            'id_card' => '903456-34-3456',
            'address' => '789 Jalan Sultan Ismail, Kuala Lumpur',
            'license_plate' => 'GHI9012',
            'vehicle_type' => 'MPV',
            'vehicle_color' => 'Silver',
            'vehicle_brand' => 'Honda',
            'vehicle_model' => 'Odyssey',
            'registration_date' => '2023-05-10',
            'status' => 'active'
        ],
        [
            'owner_code' => 'OWNER004',
            'name' => 'Test User',
            'phone' => '015-6789012',
            'id_card' => '904567-45-4567',
            'address' => '999 Jalan Test, Kuala Lumpur',
            'license_plate' => 'PPU5500',
            'vehicle_type' => 'Sedan',
            'vehicle_color' => 'Blue',
            'vehicle_brand' => 'Proton',
            'vehicle_model' => 'Saga',
            'registration_date' => '2023-06-01',
            'status' => 'active'
        ]
    ];
    
    // 检查是否已有数据
    $stmt = $pdo->query("SELECT COUNT(*) as count FROM vehicle_owners");
    $result = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($result['count'] == 0) {
        $insertStmt = $pdo->prepare("
            INSERT INTO vehicle_owners 
            (owner_code, name, phone, id_card, address, license_plate, vehicle_type, vehicle_color, vehicle_brand, vehicle_model, registration_date, status) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        
        foreach ($testData as $data) {
            $insertStmt->execute([
                $data['owner_code'],
                $data['name'],
                $data['phone'],
                $data['id_card'],
                $data['address'],
                $data['license_plate'],
                $data['vehicle_type'],
                $data['vehicle_color'],
                $data['vehicle_brand'],
                $data['vehicle_model'],
                $data['registration_date'],
                $data['status']
            ]);
        }
        
        echo "<p style='color: green;'>✓ Inserted " . count($testData) . " test records</p>";
    } else {
        echo "<p style='color: blue;'>ℹ Database already contains {$result['count']} records</p>";
    }
    
    // 显示表结构
    echo "<h2>Database Structure</h2>";
    
    echo "<h3>vehicle_owners table:</h3>";
    $stmt = $pdo->query("DESCRIBE vehicle_owners");
    $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo "<table border='1' style='border-collapse: collapse; margin: 10px 0;'>";
    echo "<tr><th>Field</th><th>Type</th><th>Null</th><th>Key</th><th>Default</th><th>Extra</th></tr>";
    foreach ($columns as $column) {
        echo "<tr>";
        echo "<td>{$column['Field']}</td>";
        echo "<td>{$column['Type']}</td>";
        echo "<td>{$column['Null']}</td>";
        echo "<td>{$column['Key']}</td>";
        echo "<td>{$column['Default']}</td>";
        echo "<td>{$column['Extra']}</td>";
        echo "</tr>";
    }
    echo "</table>";
    
    echo "<h3>access_logs table:</h3>";
    $stmt = $pdo->query("DESCRIBE access_logs");
    $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo "<table border='1' style='border-collapse: collapse; margin: 10px 0;'>";
    echo "<tr><th>Field</th><th>Type</th><th>Null</th><th>Key</th><th>Default</th><th>Extra</th></tr>";
    foreach ($columns as $column) {
        echo "<tr>";
        echo "<td>{$column['Field']}</td>";
        echo "<td>{$column['Type']}</td>";
        echo "<td>{$column['Null']}</td>";
        echo "<td>{$column['Key']}</td>";
        echo "<td>{$column['Default']}</td>";
        echo "<td>{$column['Extra']}</td>";
        echo "</tr>";
    }
    echo "</table>";
    
    echo "<h2>Test Data</h2>";
    $stmt = $pdo->query("SELECT * FROM vehicle_owners LIMIT 5");
    $owners = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo "<table border='1' style='border-collapse: collapse; margin: 10px 0;'>";
    if (!empty($owners)) {
        echo "<tr>";
        foreach (array_keys($owners[0]) as $key) {
            echo "<th>$key</th>";
        }
        echo "</tr>";
        foreach ($owners as $owner) {
            echo "<tr>";
            foreach ($owner as $value) {
                echo "<td>" . htmlspecialchars($value) . "</td>";
            }
            echo "</tr>";
        }
    }
    echo "</table>";
    
    echo "<p style='color: green; font-size: 18px; font-weight: bold;'>✓ Database initialization completed successfully!</p>";
    echo "<p><a href='api-test.php' style='background: #667eea; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>Test API Connection</a></p>";
    echo "<p><a href='index.html' style='background: #28a745; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>Go to Main System</a></p>";
    
} catch (PDOException $e) {
    echo "<p style='color: red;'>✗ Database initialization failed: " . $e->getMessage() . "</p>";
    echo "<p>Please check your MySQL server is running and credentials are correct.</p>";
}
?>
