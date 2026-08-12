# Vehicle Scan System

A web-based security system for scanning license plates, querying vehicle owner information, managing owner records, and tracking access logs.

![Scan Page](docs/screenshots/01-scan-page.png)

## Features

- **AI License Plate Scan** – Camera-based recognition with PlateRecognizer API + Tesseract OCR fallback
- **Manual Search** – Search by license plate or owner code
- **Owner Management** – Add, edit, delete, and search owner records
- **Access Logs** – View scan/manual access history with date filters and statistics
- **Mobile Friendly** – Responsive UI with fixed bottom navigation

## Tech Stack

| Layer | Technology |
|-------|------------|
| Frontend | HTML5, CSS3, JavaScript (ES6+) |
| Backend | PHP 7.4+ |
| Database | MySQL 5.7+ |
| OCR | Tesseract.js |
| AI Recognition | PlateRecognizer API |
| Icons | Font Awesome 6 |

---

## User Manual

### 1. Scan Page (`index.html`)

Use this page to identify a vehicle and view owner details.

![Scan Page](docs/screenshots/01-scan-page.png)

**Steps:**
1. Open the **Scan** page from the bottom navigation.
2. Click **Start AI Scan** and allow camera permission.
3. Point the license plate at the **green center box** (works from farther distances).
4. Wait for automatic recognition – owner info appears when a match is found.
5. Alternatively, enter a license plate manually and click **Search**.

**Tips:**
- Keep the plate inside the horizontal green frame.
- Good lighting improves recognition speed.
- Use manual input if the camera cannot detect the plate.

---

### 2. Owner Management (`manage.html`)

Manage all registered vehicle owners in the system.

![Owner Management](docs/screenshots/02-manage-page.png)

**Steps:**
1. Open **Manage** from the bottom navigation.
2. Use the search bar to find owners by name, code, or license plate.
3. Click **+ Add Owner** to register a new vehicle owner.
4. Click **Edit** on a card to update owner/vehicle details.
5. Click **Delete** to remove an owner record.

**Owner fields:**
- Owner Code, Name, Phone, ID Card
- License Plate, Vehicle Type/Color/Brand/Model
- Registration Date, Status (Active / Inactive / Suspended), Notes

---

### 3. Access Logs (`logs.html`)

View all scan and manual lookup activity.

![Access Logs](docs/screenshots/03-logs-page.png)

**Steps:**
1. Open **Logs** from the bottom navigation.
2. By default, logs are filtered to **today's date**.
3. Adjust **Start Date**, **End Date**, or **Access Type** and click **Filter**.
4. Click **Reset** to return to today's logs.

**Each log entry shows:**
- Owner name and code
- License plate
- Access time
- Access type (Scan / Manual)
- IP address and browser info

**Statistics cards:**
- Total Visits
- Scan Access
- Manual Access
- Most Active Date

---

### 4. Bottom Navigation

All main pages share a fixed bottom navigation bar:

| Icon | Page | Description |
|------|------|-------------|
| Camera | Scan | License plate scanning |
| Users | Manage | Owner CRUD management |
| History | Logs | Access log viewer |

The navigation stays visible at the bottom of the screen – no need to scroll down.

---

## Installation

### Requirements

- PHP 7.4+
- MySQL 5.7+
- Apache or Nginx (XAMPP recommended for local development)
- Modern browser with camera support (HTTPS recommended for production)

### Local Setup (XAMPP)

1. **Clone the repository**
   ```bash
   git clone https://github.com/Wilson19-06/Vehicle-Scan-System.git
   cd Vehicle-Scan-System
   ```

2. **Copy to web root**
   ```
   C:\xampp\htdocs\vehiclescan
   ```

3. **Create database**
   - Open phpMyAdmin → create database `vehicle_security_system`
   - Import `database.sql` or run `init-database.php` in browser

4. **Configure database**
   ```bash
   cp config.example.php config.php
   ```
   Edit `config.php`:
   ```php
   define('DB_HOST', 'localhost');
   define('DB_USER', 'root');
   define('DB_PASS', '');
   define('DB_NAME', 'vehicle_security_system');
   ```

5. **Start XAMPP** (Apache + MySQL)

6. **Open in browser**
   ```
   http://localhost/vehiclescan/index.html
   ```

### Cloud Deployment

1. Upload all files to your hosting (e.g. cPanel / iFastNet).
2. **Do not upload `config.php`** – create it on the server with cloud DB credentials.
3. Import database tables on the cloud MySQL server.
4. Ensure Remote MySQL allows your server IP (if DB is remote).
5. After uploading, hard-refresh the browser (`Ctrl+F5`) to load latest CSS/JS.

---

## API Endpoints

| Action | Method | Description |
|--------|--------|-------------|
| `getAllOwners` | GET | List all owners |
| `getOwnerByLicensePlate` | GET | Find owner by plate |
| `getAllPlates` | GET | List all license plates |
| `createOwner` | POST | Add new owner |
| `updateOwner` | PUT | Update owner |
| `deleteOwner` | DELETE | Delete owner |
| `scanOwner` | POST | Manual code lookup + log |
| `getAccessLogs` | GET | Fetch access logs |

Example:
```
GET /api.php?action=getAccessLogs&from=2026-08-12&to=2026-08-12
```

---

## Project Structure

```
vehiclescan/
├── index.html          # Scan page
├── manage.html         # Owner management
├── logs.html           # Access logs
├── script.js           # Scan & OCR logic
├── manage.js           # Owner CRUD logic
├── logs.js             # Logs display logic
├── styles.css          # Shared styles
├── api.php             # REST API backend
├── config.php          # DB config (local only, not in git)
├── config.example.php  # Config template
├── database.sql        # Database schema + sample data
├── init-database.php   # DB setup script
└── docs/screenshots/   # README screenshots
```

---

## Troubleshooting

| Problem | Solution |
|---------|----------|
| Network error on Manage/Logs | Check `config.php` DB credentials and MySQL is running |
| Logs show wrong data | Ensure latest `api.php` and `logs.js` are deployed |
| Collation error on cloud | Use latest `api.php` (PHP merge, no SQL JOIN) |
| UI not updating after upload | Hard refresh (`Ctrl+F5`) or add `?v=1` to URL |
| Camera not working | Allow browser camera permission; use HTTPS on mobile |
| Scan is slow | Ensure PlateRecognizer API token is set in `script.js` |

---

## License

This project is for educational and security management purposes.

## Author

**Wilson** – [Wilson19-06](https://github.com/Wilson19-06)
