// 全局变量
let logs = [];
let filteredLogs = [];

// DOM 元素
const dateFrom = document.getElementById('dateFrom');
const dateTo = document.getElementById('dateTo');
const accessType = document.getElementById('accessType');
const filterBtn = document.getElementById('filterBtn');
const resetBtn = document.getElementById('resetBtn');
const statsSection = document.getElementById('statsSection');
const logsList = document.getElementById('logsList');
const loading = document.getElementById('loading');
const errorMessage = document.getElementById('errorMessage');
const errorText = document.getElementById('errorText');

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    initializeEventListeners();
    setDefaultDates();
    loadLogs();
});

// 事件监听器
function initializeEventListeners() {
    filterBtn.addEventListener('click', loadLogs);
    resetBtn.addEventListener('click', resetFilters);
}

// Format local YYYY-MM-DD (avoid UTC day shift)
function formatLocalDate(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

// Default dates = today only
function setDefaultDates() {
    const today = formatLocalDate(new Date());
    dateFrom.value = today;
    dateTo.value = today;
}

// Load access logs from database
async function loadLogs() {
    try {
        showLoading('Loading access logs...');
        hideError();

        const params = new URLSearchParams();
        if (dateFrom.value) params.set('from', dateFrom.value);
        if (dateTo.value) params.set('to', dateTo.value);
        if (accessType.value) params.set('type', accessType.value);

        const response = await fetch(`api.php?action=getAccessLogs&${params.toString()}`);
        const data = await response.json();

        if (!data.success) {
            throw new Error(data.error || 'Failed to load logs');
        }

        logs = data.data || [];
        filteredLogs = [...logs];

        displayStats();
        displayLogs();
    } catch (error) {
        console.error('Failed to load access logs:', error);
        showError(error.message || 'Network error, please check connection');
        logs = [];
        filteredLogs = [];
        displayStats();
        displayLogs();
    } finally {
        hideLoading();
    }
}

// Reset filters to today
function resetFilters() {
    accessType.value = '';
    setDefaultDates();
    loadLogs();
}

// Display statistics
function displayStats() {
    const total = filteredLogs.length;
    const scanCount = filteredLogs.filter(log => log.access_type === 'scan').length;
    const manualCount = filteredLogs.filter(log => log.access_type === 'manual').length;

    const dailyStats = {};
    filteredLogs.forEach(log => {
        const date = (log.access_time || '').split(' ')[0].split('T')[0];
        if (date) {
            dailyStats[date] = (dailyStats[date] || 0) + 1;
        }
    });

    const mostActiveDate = Object.keys(dailyStats).reduce((a, b) =>
        dailyStats[a] > dailyStats[b] ? a : b, Object.keys(dailyStats)[0]
    );

    statsSection.innerHTML = `
        <div class="stats-grid">
            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-eye"></i>
                </div>
                <div class="stat-content">
                    <div class="stat-number">${total}</div>
                    <div class="stat-label">Total Visits</div>
                </div>
            </div>

            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-camera"></i>
                </div>
                <div class="stat-content">
                    <div class="stat-number">${scanCount}</div>
                    <div class="stat-label">Scan Access</div>
                </div>
            </div>

            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-keyboard"></i>
                </div>
                <div class="stat-content">
                    <div class="stat-number">${manualCount}</div>
                    <div class="stat-label">Manual Access</div>
                </div>
            </div>

            <div class="stat-card">
                <div class="stat-icon">
                    <i class="fas fa-calendar-day"></i>
                </div>
                <div class="stat-content">
                    <div class="stat-number">${mostActiveDate || 'N/A'}</div>
                    <div class="stat-label">Most Active Date</div>
                </div>
            </div>
        </div>
    `;
}

// Display logs list
function displayLogs() {
    if (filteredLogs.length === 0) {
        logsList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-history"></i>
                <p>No access records</p>
            </div>
        `;
        return;
    }

    const html = filteredLogs.map(log => {
        const ownerName = log.owner_name || log.owner_code || 'Unknown';
        const plate = log.license_plate || '-';
        return `
        <div class="log-card">
            <div class="log-header">
                <div class="log-owner">
                    <div class="log-avatar">
                        ${ownerName.charAt(0)}
                    </div>
                    <div class="log-info">
                        <h4>${escapeHtml(ownerName)}</h4>
                        <p>Code: ${escapeHtml(log.owner_code || '-')}</p>
                    </div>
                </div>
                <div class="log-type ${log.access_type}">
                    <i class="fas fa-${log.access_type === 'scan' ? 'camera' : 'keyboard'}"></i>
                    ${log.access_type === 'scan' ? 'Scan' : 'Manual'}
                </div>
            </div>

            <div class="log-body">
                <div class="log-details">
                    <div class="log-detail">
                        <span class="label">License Plate:</span>
                        <span class="value">${escapeHtml(plate)}</span>
                    </div>
                    <div class="log-detail">
                        <span class="label">Access Time:</span>
                        <span class="value">${formatDateTime(log.access_time)}</span>
                    </div>
                    <div class="log-detail">
                        <span class="label">IP Address:</span>
                        <span class="value">${escapeHtml(log.ip_address || '-')}</span>
                    </div>
                    <div class="log-detail">
                        <span class="label">User Agent:</span>
                        <span class="value">${getShortUserAgent(log.user_agent || '')}</span>
                    </div>
                </div>
            </div>
        </div>
    `;
    }).join('');

    logsList.innerHTML = html;
}

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

// Get short user agent information
function getShortUserAgent(userAgent) {
    if (!userAgent) return 'Unknown';
    if (userAgent.includes('Chrome')) return 'Chrome';
    if (userAgent.includes('Firefox')) return 'Firefox';
    if (userAgent.includes('Safari')) return 'Safari';
    if (userAgent.includes('Edge')) return 'Edge';
    return 'Unknown';
}

// Format date time
function formatDateTime(dateString) {
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return dateString || '-';
    return date.toLocaleString();
}

// Show loading state
function showLoading(message = 'Loading...') {
    loading.querySelector('p').textContent = message;
    loading.style.display = 'block';
}

// Hide loading state
function hideLoading() {
    loading.style.display = 'none';
}

// Show error message
function showError(message) {
    errorText.textContent = message;
    errorMessage.style.display = 'flex';
}

// Hide error message
function hideError() {
    errorMessage.style.display = 'none';
}
