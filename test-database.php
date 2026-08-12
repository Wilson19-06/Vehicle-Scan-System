<?php
require_once 'config.php';

echo "<h1>Database Connection Test</h1>";

try {
    $pdo = getDBConnection();
    echo "<p style='color: green;'>✓ Database connection successful</p>";
    
    // Check if PPU5500 exists
    $stmt = $pdo->prepare("SELECT * FROM vehicle_owners WHERE license_plate = ?");
    $stmt->execute(['PPU5500']);
    $owner = $stmt->fetch();
    
    if ($owner) {
        echo "<p style='color: green;'>✓ PPU5500 found in database</p>";
        echo "<pre>";
        print_r($owner);
        echo "</pre>";
    } else {
        echo "<p style='color: red;'>✗ PPU5500 not found in database</p>";
        
        // Show all license plates
        $stmt = $pdo->prepare("SELECT license_plate, owner_code, name FROM vehicle_owners");
        $stmt->execute();
        $allOwners = $stmt->fetchAll();
        
        echo "<h3>All license plates in database:</h3>";
        echo "<ul>";
        foreach ($allOwners as $owner) {
            echo "<li>{$owner['license_plate']} - {$owner['owner_code']} - {$owner['name']}</li>";
        }
        echo "</ul>";
    }
    
    // Test API endpoint
    echo "<h3>Testing API endpoint:</h3>";
    
    // Test different formats
    $testPlates = ['PPU5500', 'PPU 5500', 'PPU-5500'];
    
    foreach ($testPlates as $plate) {
        $url = "http://localhost/vehiclescan/api.php?action=getOwnerByLicensePlate&plate=" . urlencode($plate);
        echo "<h4>Testing: $plate</h4>";
        echo "<p>URL: <a href='$url' target='_blank'>$url</a></p>";
        
        $context = stream_context_create([
            'http' => [
                'method' => 'GET',
                'timeout' => 5
            ]
        ]);
        
        $response = @file_get_contents($url, false, $context);
        if ($response === false) {
            echo "<p style='color: red;'>✗ API request failed</p>";
        } else {
            echo "<pre style='background: #f5f5f5; padding: 10px; border-radius: 5px;'>";
            echo htmlspecialchars($response);
            echo "</pre>";
            
            $data = json_decode($response, true);
            if ($data && $data['success']) {
                echo "<p style='color: green;'>✓ Found owner: " . $data['data']['name'] . "</p>";
                break; // Stop testing if found
            }
        }
        echo "<hr>";
    }
    
} catch (Exception $e) {
    echo "<p style='color: red;'>✗ Database connection failed: " . $e->getMessage() . "</p>";
}
?>
