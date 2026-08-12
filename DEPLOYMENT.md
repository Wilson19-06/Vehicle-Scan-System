# 部署说明

## 快速开始

### 1. 环境准备
确保您的服务器已安装：
- PHP 7.4 或更高版本
- MySQL 5.7 或更高版本
- Web服务器（Apache/Nginx）

### 2. 文件部署
将所有文件上传到Web服务器目录，例如：
- Apache: `/var/www/html/vehiclescan/`
- XAMPP: `C:\xampp\htdocs\vehiclescan\`
- Nginx: `/usr/share/nginx/html/vehiclescan/`

### 3. 数据库设置
```bash
# 登录MySQL
mysql -u root -p

# 导入数据库
source /path/to/vehiclescan/database.sql
```

### 4. 配置数据库连接
编辑 `config.php` 文件：
```php
define('DB_HOST', 'localhost');
define('DB_USER', 'your_username');
define('DB_PASS', 'your_password');
define('DB_NAME', 'vehicle_security_system');
```

### 5. 设置权限
```bash
# 设置文件权限
chmod 755 /path/to/vehiclescan
chmod 644 /path/to/vehiclescan/*.php
chmod 644 /path/to/vehiclescan/*.html
chmod 644 /path/to/vehiclescan/*.css
chmod 644 /path/to/vehiclescan/*.js
```

### 6. 访问系统
打开浏览器访问：
```
http://your-domain/vehiclescan/
```

## 测试功能

### 1. 测试车牌号识别
访问 `test.html` 页面测试OCR功能：
```
http://your-domain/vehiclescan/test.html
```

### 2. 添加测试数据
系统已包含示例车主数据：
- 张三 (京A12345)
- 李四 (京B67890)  
- 王五 (京C11111)

### 3. 功能测试清单
- [ ] 摄像头权限正常
- [ ] OCR识别功能正常
- [ ] 车牌号识别准确
- [ ] 车主信息查询正常
- [ ] 管理功能正常
- [ ] 访问日志记录正常

## 常见问题

### Q: 摄像头无法启动
A: 确保使用HTTPS协议，检查浏览器权限设置

### Q: OCR识别不准确
A: 确保车牌号清晰可见，光线充足，调整摄像头角度

### Q: 数据库连接失败
A: 检查config.php中的数据库配置信息

### Q: 页面显示异常
A: 检查文件权限，确保Web服务器可以读取所有文件

## 性能优化

### 1. 启用Gzip压缩
在Apache的.htaccess中添加：
```apache
<IfModule mod_deflate.c>
    AddOutputFilterByType DEFLATE text/plain
    AddOutputFilterByType DEFLATE text/html
    AddOutputFilterByType DEFLATE text/xml
    AddOutputFilterByType DEFLATE text/css
    AddOutputFilterByType DEFLATE application/xml
    AddOutputFilterByType DEFLATE application/xhtml+xml
    AddOutputFilterByType DEFLATE application/rss+xml
    AddOutputFilterByType DEFLATE application/javascript
    AddOutputFilterByType DEFLATE application/x-javascript
</IfModule>
```

### 2. 设置缓存头
```apache
<IfModule mod_expires.c>
    ExpiresActive on
    ExpiresByType text/css "access plus 1 year"
    ExpiresByType application/javascript "access plus 1 year"
    ExpiresByType image/png "access plus 1 year"
    ExpiresByType image/jpg "access plus 1 year"
    ExpiresByType image/jpeg "access plus 1 year"
</IfModule>
```

### 3. 数据库优化
- 为常用查询字段添加索引
- 定期清理访问日志
- 优化数据库配置

## 安全建议

1. **使用HTTPS**: 生产环境必须使用SSL证书
2. **数据库安全**: 使用强密码，限制数据库访问权限
3. **文件权限**: 设置适当的文件权限
4. **输入验证**: 所有用户输入都经过验证
5. **访问控制**: 考虑添加用户认证系统
6. **日志监控**: 定期检查访问日志

## 备份策略

### 1. 数据库备份
```bash
# 创建备份
mysqldump -u root -p vehicle_security_system > backup_$(date +%Y%m%d).sql

# 恢复备份
mysql -u root -p vehicle_security_system < backup_20240101.sql
```

### 2. 文件备份
```bash
# 备份整个项目目录
tar -czf vehiclescan_backup_$(date +%Y%m%d).tar.gz /path/to/vehiclescan/
```

## 更新维护

### 1. 定期更新
- 检查PHP和MySQL版本
- 更新依赖库
- 应用安全补丁

### 2. 监控日志
- 检查错误日志
- 监控访问日志
- 分析性能指标

### 3. 数据清理
- 定期清理过期日志
- 优化数据库表
- 清理临时文件

---

如有问题，请参考README.md或联系技术支持。
