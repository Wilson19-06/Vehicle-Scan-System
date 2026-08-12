<?php
require_once 'config.php';

// 设置CORS头
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Content-Type: application/json');

// 处理预检请求
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// 获取请求方法和action参数
$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? '';

// 调试信息
error_log("API Debug - Method: $method, Action: $action, GET: " . json_encode($_GET));

// 路由处理
switch ($action) {
    case 'getOwnerInfo':
        if ($method === 'GET') {
            getOwnerInfo();
        } else {
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
        }
        break;
        
    case 'getOwnerByLicensePlate':
        if ($method === 'GET') {
            getOwnerByLicensePlate();
        } else {
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
        }
        break;
    
    case 'getAllPlates':
        if ($method === 'GET') {
            getAllPlates();
        } else {
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
        }
        break;
        
    case 'getAllOwners':
        if ($method === 'GET') {
            getAllOwners();
        } else {
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
        }
        break;
    case 'createOwner':
        if ($method === 'POST') {
            createOwner();
        } else {
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
        }
        break;
    case 'updateOwner':
        if ($method === 'PUT') {
            updateOwner();
        } else {
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
        }
        break;
    case 'deleteOwner':
        if ($method === 'DELETE') {
            deleteOwner();
        } else {
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
        }
        break;
    case 'scanOwner':
        if ($method === 'POST') {
            scanOwner();
        } else {
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
        }
        break;
    case 'getAccessLogs':
        if ($method === 'GET') {
            getAccessLogs();
        } else {
            http_response_code(405);
            echo json_encode(['error' => 'Method not allowed']);
        }
        break;
    default:
        http_response_code(404);
        echo json_encode(['error' => 'API not found', 'debug' => ['method' => $method, 'action' => $action, 'available_actions' => ['getOwnerInfo', 'getOwnerByLicensePlate', 'getAllOwners', 'createOwner', 'updateOwner', 'deleteOwner', 'scanOwner', 'getAccessLogs']]]);
        break;
}

// 根据车主代码获取车主信息
function getOwnerInfo() {
    $ownerCode = $_GET['code'] ?? '';
    
    if (empty($ownerCode)) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing owner code parameter']);
        return;
    }
    
    try {
        $pdo = getDBConnection();
        $stmt = $pdo->prepare("SELECT * FROM vehicle_owners WHERE owner_code = ? AND status = 'active'");
        $stmt->execute([$ownerCode]);
        $owner = $stmt->fetch();
        
        if ($owner) {
            // Log access
            logAccess($ownerCode, 'scan');
            echo json_encode(['success' => true, 'data' => $owner]);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Owner information not found']);
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Server error: ' . $e->getMessage()]);
    }
}

// 根据车牌号码获取车主信息
function getOwnerByLicensePlate() {
    $licensePlate = $_GET['plate'] ?? '';
    $shouldLog = ($_GET['log'] ?? '1') !== '0';
    $accessType = $_GET['access_type'] ?? 'scan';
    if (!in_array($accessType, ['scan', 'manual'], true)) {
        $accessType = 'scan';
    }
    
    if (empty($licensePlate)) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing license plate parameter']);
        return;
    }
    
    try {
        $pdo = getDBConnection();
        
        // Log the search attempt
        error_log("Searching for license plate: " . $licensePlate);
        
        // Try exact match first
        $stmt = $pdo->prepare("SELECT * FROM vehicle_owners WHERE license_plate = ? AND status = 'active'");
        $stmt->execute([$licensePlate]);
        $owner = $stmt->fetch();
        
        if ($owner) {
            error_log("Found exact match: " . $owner['license_plate']);
        }
        
        // If not found, try with spaces removed
        if (!$owner) {
            $licensePlateNoSpaces = str_replace(' ', '', $licensePlate);
            error_log("Trying without spaces: " . $licensePlateNoSpaces);
            $stmt = $pdo->prepare("SELECT * FROM vehicle_owners WHERE REPLACE(license_plate, ' ', '') = ? AND status = 'active'");
            $stmt->execute([$licensePlateNoSpaces]);
            $owner = $stmt->fetch();
            
            if ($owner) {
                error_log("Found match without spaces: " . $owner['license_plate']);
            }
        }
        
        // If still not found, try with spaces added
        if (!$owner) {
            $licensePlateWithSpaces = preg_replace('/([A-Z])(\d)/', '$1 $2', $licensePlate);
            error_log("Trying with spaces: " . $licensePlateWithSpaces);
            $stmt = $pdo->prepare("SELECT * FROM vehicle_owners WHERE license_plate = ? AND status = 'active'");
            $stmt->execute([$licensePlateWithSpaces]);
            $owner = $stmt->fetch();
            
            if ($owner) {
                error_log("Found match with spaces: " . $owner['license_plate']);
            }
        }
        
        if ($owner) {
            if ($shouldLog) {
                logAccess($owner['owner_code'], $accessType);
            }
            echo json_encode(['success' => true, 'data' => $owner]);
        } else {
            // Log all license plates in database for debugging
            $stmt = $pdo->query("SELECT license_plate FROM vehicle_owners WHERE status = 'active'");
            $allPlates = $stmt->fetchAll(PDO::FETCH_COLUMN);
            error_log("All license plates in database: " . implode(', ', $allPlates));
            
            http_response_code(404);
            echo json_encode(['error' => 'No owner information found for license plate: ' . $licensePlate]);
        }
    } catch (Exception $e) {
        error_log("Database error: " . $e->getMessage());
        http_response_code(500);
        echo json_encode(['error' => 'Database error: ' . $e->getMessage()]);
    }
}

// 扫描车主（通过二维码或手动输入）
function scanOwner() {
    $input = json_decode(file_get_contents('php://input'), true);
    $ownerCode = $input['code'] ?? '';
    $accessType = $input['access_type'] ?? 'scan';
    if (!in_array($accessType, ['scan', 'manual'], true)) {
        $accessType = 'scan';
    }
    
    if (empty($ownerCode)) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing owner code']);
        return;
    }
    
    try {
        $pdo = getDBConnection();
        $stmt = $pdo->prepare("SELECT * FROM vehicle_owners WHERE owner_code = ? AND status = 'active'");
        $stmt->execute([$ownerCode]);
        $owner = $stmt->fetch();
        
        if ($owner) {
            // Log access
            logAccess($ownerCode, $accessType);
            echo json_encode(['success' => true, 'data' => $owner]);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Owner information not found']);
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Server error: ' . $e->getMessage()]);
    }
}

// 获取访问日志（关联真实车主信息）
// 获取访问日志（关联真实车主信息；PHP 合并，避免云端 collation 冲突）
function getAccessLogs() {
    $dateFrom = $_GET['from'] ?? '';
    $dateTo = $_GET['to'] ?? '';
    $accessType = $_GET['type'] ?? '';

    try {
        $pdo = getDBConnection();

        $sql = "
            SELECT
                id,
                owner_code,
                access_time,
                access_type,
                ip_address,
                user_agent
            FROM access_logs
            WHERE 1=1
        ";
        $params = [];

        if ($dateFrom !== '') {
            $sql .= " AND DATE(access_time) >= ?";
            $params[] = $dateFrom;
        }
        if ($dateTo !== '') {
            $sql .= " AND DATE(access_time) <= ?";
            $params[] = $dateTo;
        }
        if ($accessType !== '') {
            $sql .= " AND access_type = ?";
            $params[] = $accessType;
        }

        $sql .= " ORDER BY access_time DESC LIMIT 500";

        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $logs = $stmt->fetchAll();

        // Build owner lookup in PHP (no SQL JOIN → no collation mix error on cloud)
        $ownersByCode = [];
        $ownerStmt = $pdo->query("SELECT owner_code, name, license_plate, phone FROM vehicle_owners");
        if ($ownerStmt) {
            foreach ($ownerStmt->fetchAll() as $owner) {
                $code = (string)($owner['owner_code'] ?? '');
                if ($code !== '') {
                    $ownersByCode[$code] = $owner;
                }
            }
        }

        foreach ($logs as &$log) {
            $code = (string)($log['owner_code'] ?? '');
            $owner = $ownersByCode[$code] ?? null;
            $log['owner_name'] = $owner['name'] ?? ($code !== '' ? $code : 'Unknown');
            $log['license_plate'] = $owner['license_plate'] ?? null;
            $log['phone'] = $owner['phone'] ?? null;
        }
        unset($log);

        echo json_encode(['success' => true, 'data' => $logs]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Server error: ' . $e->getMessage()]);
    }
}

// 获取所有车牌号（用于模糊匹配）
function getAllPlates() {
    try {
        $pdo = getDBConnection();
        $stmt = $pdo->prepare("SELECT DISTINCT license_plate FROM vehicle_owners WHERE status = 'active' ORDER BY license_plate");
        $stmt->execute();
        $plates = $stmt->fetchAll();
        
        echo json_encode(['success' => true, 'data' => $plates]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Server error: ' . $e->getMessage()]);
    }
}

// 获取所有车主信息
function getAllOwners() {
    try {
        $pdo = getDBConnection();
        $stmt = $pdo->prepare("SELECT id, owner_code, name, phone, license_plate, status, created_at FROM vehicle_owners ORDER BY created_at DESC");
        $stmt->execute();
        $owners = $stmt->fetchAll();
        
        echo json_encode(['success' => true, 'data' => $owners]);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => '服务器错误: ' . $e->getMessage()]);
    }
}

// 创建新车主
function createOwner() {
    $input = json_decode(file_get_contents('php://input'), true);
    
    $requiredFields = ['owner_code', 'name', 'phone', 'id_card', 'license_plate'];
    foreach ($requiredFields as $field) {
        if (empty($input[$field])) {
            http_response_code(400);
            echo json_encode(['error' => "Missing required field: $field"]);
            return;
        }
    }
    
    try {
        $pdo = getDBConnection();
        $stmt = $pdo->prepare("
            INSERT INTO vehicle_owners 
            (owner_code, name, phone, id_card, address, license_plate, vehicle_type, 
             vehicle_color, vehicle_brand, vehicle_model, registration_date, status, notes) 
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        
        $stmt->execute([
            $input['owner_code'],
            $input['name'],
            $input['phone'],
            $input['id_card'],
            $input['address'] ?? '',
            $input['license_plate'],
            $input['vehicle_type'] ?? '',
            $input['vehicle_color'] ?? '',
            $input['vehicle_brand'] ?? '',
            $input['vehicle_model'] ?? '',
            $input['registration_date'] ?? date('Y-m-d'),
            $input['status'] ?? 'active',
            $input['notes'] ?? ''
        ]);
        
        echo json_encode(['success' => true, 'message' => 'Owner information created successfully']);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Creation failed: ' . $e->getMessage()]);
    }
}

// 更新车主信息
function updateOwner() {
    $input = json_decode(file_get_contents('php://input'), true);
    $id = $input['id'] ?? 0;
    
    if (empty($id)) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing owner ID']);
        return;
    }
    
    try {
        $pdo = getDBConnection();
        $stmt = $pdo->prepare("
            UPDATE vehicle_owners SET 
            name = ?, phone = ?, id_card = ?, address = ?, license_plate = ?, 
            vehicle_type = ?, vehicle_color = ?, vehicle_brand = ?, vehicle_model = ?, 
            status = ?, notes = ?, updated_at = CURRENT_TIMESTAMP
            WHERE id = ?
        ");
        
        $stmt->execute([
            $input['name'],
            $input['phone'],
            $input['id_card'],
            $input['address'] ?? '',
            $input['license_plate'],
            $input['vehicle_type'] ?? '',
            $input['vehicle_color'] ?? '',
            $input['vehicle_brand'] ?? '',
            $input['vehicle_model'] ?? '',
            $input['status'] ?? 'active',
            $input['notes'] ?? '',
            $id
        ]);
        
        echo json_encode(['success' => true, 'message' => 'Owner information updated successfully']);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Update failed: ' . $e->getMessage()]);
    }
}

// 删除车主
function deleteOwner() {
    $input = json_decode(file_get_contents('php://input'), true);
    $id = $input['id'] ?? 0;
    
    if (empty($id)) {
        http_response_code(400);
        echo json_encode(['error' => 'Missing owner ID']);
        return;
    }
    
    try {
        $pdo = getDBConnection();
        
        // Resolve owner_code in PHP first to avoid collation issues on cloud
        $codeStmt = $pdo->prepare("SELECT owner_code FROM vehicle_owners WHERE id = ?");
        $codeStmt->execute([$id]);
        $ownerRow = $codeStmt->fetch();

        if ($ownerRow) {
            $logStmt = $pdo->prepare("DELETE FROM access_logs WHERE owner_code = ?");
            $logStmt->execute([$ownerRow['owner_code']]);
        }
        
        // 删除车主记录
        $stmt = $pdo->prepare("DELETE FROM vehicle_owners WHERE id = ?");
        $stmt->execute([$id]);
        
        if ($stmt->rowCount() > 0) {
            echo json_encode(['success' => true, 'message' => 'Owner information deleted successfully']);
        } else {
            http_response_code(404);
            echo json_encode(['error' => 'Owner not found']);
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Delete failed: ' . $e->getMessage()]);
    }
}

// 记录访问日志
function logAccess($ownerCode, $accessType) {
    try {
        $pdo = getDBConnection();
        $stmt = $pdo->prepare("
            INSERT INTO access_logs (owner_code, access_type, ip_address, user_agent) 
            VALUES (?, ?, ?, ?)
        ");
        
        $stmt->execute([
            $ownerCode,
            $accessType,
            $_SERVER['REMOTE_ADDR'] ?? '',
            $_SERVER['HTTP_USER_AGENT'] ?? ''
        ]);
    } catch (Exception $e) {
        // Log failure does not affect main functionality
        error_log("Access log recording failed: " . $e->getMessage());
    }
}
?>
