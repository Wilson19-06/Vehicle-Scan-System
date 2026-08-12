-- 安保系统数据库结构
CREATE DATABASE IF NOT EXISTS vehicle_security_system;
USE vehicle_security_system;

-- 车主信息表
CREATE TABLE vehicle_owners (
    id INT AUTO_INCREMENT PRIMARY KEY,
    owner_code VARCHAR(20) UNIQUE NOT NULL COMMENT '车主识别码（用于二维码扫描）',
    name VARCHAR(100) NOT NULL COMMENT '车主姓名',
    phone VARCHAR(20) NOT NULL COMMENT '手机号码',
    id_card VARCHAR(20) NOT NULL COMMENT '身份证号',
    address TEXT COMMENT '住址',
    license_plate VARCHAR(20) NOT NULL COMMENT '车牌号',
    vehicle_type VARCHAR(50) COMMENT '车辆类型',
    vehicle_color VARCHAR(20) COMMENT '车辆颜色',
    vehicle_brand VARCHAR(50) COMMENT '车辆品牌',
    vehicle_model VARCHAR(50) COMMENT '车辆型号',
    registration_date DATE COMMENT '注册日期',
    last_visit DATETIME COMMENT '最后访问时间',
    status ENUM('active', 'inactive', 'suspended') DEFAULT 'active' COMMENT '状态',
    notes TEXT COMMENT '备注信息',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- 访问记录表
CREATE TABLE access_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    owner_code VARCHAR(20) NOT NULL,
    access_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    access_type ENUM('scan', 'manual') NOT NULL COMMENT '访问类型：扫描或手动输入',
    ip_address VARCHAR(45) COMMENT '访问IP地址',
    user_agent TEXT COMMENT '用户代理信息',
    FOREIGN KEY (owner_code) REFERENCES vehicle_owners(owner_code)
);

-- 插入示例数据
INSERT INTO vehicle_owners (
    owner_code, name, phone, id_card, address, license_plate, 
    vehicle_type, vehicle_color, vehicle_brand, vehicle_model, 
    registration_date, status, notes
) VALUES 
('OWNER001', '张三', '13800138001', '110101199001011234', '北京市朝阳区某某街道123号', '京A12345', 
 '轿车', '白色', '丰田', '凯美瑞', '2023-01-15', 'active', 'VIP客户'),
 
('OWNER002', '李四', '13800138002', '110101199002021234', '北京市海淀区某某路456号', '京B67890', 
 'SUV', '黑色', '本田', 'CR-V', '2023-02-20', 'active', '普通客户'),
 
('OWNER003', '王五', '13800138003', '110101199003031234', '北京市西城区某某胡同789号', '京C11111', 
 '轿车', '红色', '大众', '帕萨特', '2023-03-10', 'active', '新客户');
