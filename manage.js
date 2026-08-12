// 全局变量
let owners = [];
let currentEditId = null;

// DOM 元素
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const addOwnerBtn = document.getElementById('addOwnerBtn');
const ownersList = document.getElementById('ownersList');
const loading = document.getElementById('loading');
const errorMessage = document.getElementById('errorMessage');
const errorText = document.getElementById('errorText');

// 模态框元素
const ownerModal = document.getElementById('ownerModal');
const modalTitle = document.getElementById('modalTitle');
const closeModal = document.getElementById('closeModal');
const cancelBtn = document.getElementById('cancelBtn');
const saveBtn = document.getElementById('saveBtn');
const ownerForm = document.getElementById('ownerForm');

// 表单元素
const ownerId = document.getElementById('ownerId');
const ownerCode = document.getElementById('ownerCode');
const ownerName = document.getElementById('ownerName');
const ownerPhone = document.getElementById('ownerPhone');
const ownerIdCard = document.getElementById('ownerIdCard');
const ownerAddress = document.getElementById('ownerAddress');
const licensePlate = document.getElementById('licensePlate');
const vehicleType = document.getElementById('vehicleType');
const vehicleColor = document.getElementById('vehicleColor');
const vehicleBrand = document.getElementById('vehicleBrand');
const vehicleModel = document.getElementById('vehicleModel');
const registrationDate = document.getElementById('registrationDate');
const ownerStatus = document.getElementById('ownerStatus');
const ownerNotes = document.getElementById('ownerNotes');

// 初始化
document.addEventListener('DOMContentLoaded', function() {
    initializeEventListeners();
    loadOwners();
});

// 事件监听器
function initializeEventListeners() {
    searchBtn.addEventListener('click', searchOwners);
    searchInput.addEventListener('keypress', function(e) {
        if (e.key === 'Enter') {
            searchOwners();
        }
    });
    
    addOwnerBtn.addEventListener('click', showAddModal);
    closeModal.addEventListener('click', hideModal);
    cancelBtn.addEventListener('click', hideModal);
    saveBtn.addEventListener('click', saveOwner);
    
    // 点击模态框外部关闭
    ownerModal.addEventListener('click', function(e) {
        if (e.target === ownerModal) {
            hideModal();
        }
    });
}

// Load owners list
async function loadOwners() {
    try {
        showLoading('Loading owner information...');
        hideError();
        
        const response = await fetch('api.php?action=getAllOwners');
        const data = await response.json();
        
        if (data.success) {
            owners = data.data;
            displayOwners(owners);
        } else {
            showError(data.error || 'Loading failed');
        }
        
    } catch (error) {
        console.error('Failed to load owners list:', error);
        showError('Network error, please check connection');
    } finally {
        hideLoading();
    }
}

// Search owners
function searchOwners() {
    const searchTerm = searchInput.value.trim().toLowerCase();
    
    if (!searchTerm) {
        displayOwners(owners);
        return;
    }
    
    const filteredOwners = owners.filter(owner => 
        owner.name.toLowerCase().includes(searchTerm) ||
        owner.owner_code.toLowerCase().includes(searchTerm) ||
        owner.license_plate.toLowerCase().includes(searchTerm) ||
        owner.phone.includes(searchTerm)
    );
    
    displayOwners(filteredOwners);
}

// Display owners list
function displayOwners(ownersList) {
    if (ownersList.length === 0) {
        document.getElementById('ownersList').innerHTML = `
            <div class="empty-state">
                <i class="fas fa-users"></i>
                <p>No owner information</p>
            </div>
        `;
        return;
    }
    
    const html = ownersList.map(owner => `
        <div class="owner-card" data-id="${owner.id}">
            <div class="owner-card-header">
                <div class="owner-avatar">
                    ${owner.name.charAt(0)}
                </div>
                <div class="owner-info">
                    <h3>${owner.name}</h3>
                    <p>Code: ${owner.owner_code}</p>
                </div>
                <div class="owner-status status-${owner.status}">
                    ${getStatusText(owner.status)}
                </div>
            </div>
            
            <div class="owner-card-body">
                <div class="info-row">
                    <span class="label">Phone:</span>
                    <span class="value">${owner.phone}</span>
                </div>
                <div class="info-row">
                    <span class="label">License Plate:</span>
                    <span class="value">${owner.license_plate}</span>
                </div>
                <div class="info-row">
                    <span class="label">Registration Time:</span>
                    <span class="value">${formatDate(owner.created_at)}</span>
                </div>
            </div>
            
            <div class="owner-card-actions">
                <button class="btn btn-sm btn-outline" onclick="editOwner(${owner.id})">
                    <i class="fas fa-edit"></i> Edit
                </button>
                <button class="btn btn-sm btn-danger" onclick="deleteOwner(${owner.id})">
                    <i class="fas fa-trash"></i> Delete
                </button>
            </div>
        </div>
    `).join('');
    
    document.getElementById('ownersList').innerHTML = html;
}

// Show add modal
function showAddModal() {
    currentEditId = null;
    modalTitle.textContent = 'Add Owner';
    clearForm();
    showModal();
}

// Edit owner
function editOwner(id) {
    const owner = owners.find(o => o.id == id);
    if (!owner) return;
    
    currentEditId = id;
    modalTitle.textContent = 'Edit Owner';
    fillForm(owner);
    showModal();
}

// Fill form
function fillForm(owner) {
    ownerId.value = owner.id || '';
    ownerCode.value = owner.owner_code || '';
    ownerName.value = owner.name || '';
    ownerPhone.value = owner.phone || '';
    ownerIdCard.value = owner.id_card || '';
    ownerAddress.value = owner.address || '';
    licensePlate.value = owner.license_plate || '';
    vehicleType.value = owner.vehicle_type || '';
    vehicleColor.value = owner.vehicle_color || '';
    vehicleBrand.value = owner.vehicle_brand || '';
    vehicleModel.value = owner.vehicle_model || '';
    registrationDate.value = owner.registration_date || '';
    ownerStatus.value = owner.status || 'active';
    ownerNotes.value = owner.notes || '';
}

// Clear form
function clearForm() {
    ownerForm.reset();
    ownerId.value = '';
    registrationDate.value = new Date().toISOString().split('T')[0];
}

// Save owner
async function saveOwner() {
    if (!validateForm()) return;
    
    try {
        showLoading('Saving...');
        hideError();
        
        const ownerData = {
            owner_code: ownerCode.value.trim(),
            name: ownerName.value.trim(),
            phone: ownerPhone.value.trim(),
            id_card: ownerIdCard.value.trim(),
            address: ownerAddress.value.trim(),
            license_plate: licensePlate.value.trim(),
            vehicle_type: vehicleType.value,
            vehicle_color: vehicleColor.value.trim(),
            vehicle_brand: vehicleBrand.value.trim(),
            vehicle_model: vehicleModel.value.trim(),
            registration_date: registrationDate.value,
            status: ownerStatus.value,
            notes: ownerNotes.value.trim()
        };
        
        if (currentEditId) {
            ownerData.id = currentEditId;
        }
        
        const response = await fetch('api.php?action=' + (currentEditId ? 'updateOwner' : 'createOwner'), {
            method: currentEditId ? 'PUT' : 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(ownerData)
        });
        
        const data = await response.json();
        hideLoading();
        
        if (data.success) {
            hideModal();
            loadOwners();
            showSuccess(data.message || 'Saved successfully');
        } else {
            showError(data.error || 'Save failed');
        }
        
    } catch (error) {
        console.error('Failed to save owner information:', error);
        hideLoading();
        showError('Network error, please check connection');
    }
}

// Delete owner
async function deleteOwner(id) {
    if (!confirm('Are you sure you want to delete this owner information?')) return;
    
    try {
        showLoading('Deleting...');
        hideError();
        
        const response = await fetch('api.php?action=deleteOwner', {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ id: id })
        });
        
        const data = await response.json();
        hideLoading();
        
        if (data.success) {
            loadOwners();
            showSuccess(data.message || 'Deleted successfully');
        } else {
            showError(data.error || 'Delete failed');
        }
        
    } catch (error) {
        console.error('Failed to delete owner information:', error);
        hideLoading();
        showError('Network error, please check connection');
    }
}

// Form validation
function validateForm() {
    const requiredFields = [
        { field: ownerCode, name: 'Owner Code' },
        { field: ownerName, name: 'Name' },
        { field: ownerPhone, name: 'Phone' },
        { field: ownerIdCard, name: 'ID Card' },
        { field: licensePlate, name: 'License Plate' }
    ];
    
    for (const { field, name } of requiredFields) {
        if (!field.value.trim()) {
            showError(`Please fill in ${name}`);
            field.focus();
            return false;
        }
    }
    
    // Validate Malaysian phone number format
    const phoneRegex = /^(\+?6?01)[0-46-9]-?[0-9]{7,8}$/;
    if (!phoneRegex.test(ownerPhone.value.trim())) {
        showError('Please enter a valid Malaysian phone number format (e.g., 012-3456789, +60123456789)');
        ownerPhone.focus();
        return false;
    }
    
    // Validate Malaysian ID card format (MyKad)
    const idCardRegex = /^\d{6}-\d{2}-\d{4}$|^\d{12}$/;
    if (!idCardRegex.test(ownerIdCard.value.trim())) {
        showError('Please enter a valid Malaysian ID card format (e.g., 123456-12-1234 or 123456121234)');
        ownerIdCard.focus();
        return false;
    }
    
    return true;
}

// Show modal
function showModal() {
    ownerModal.style.display = 'block';
    document.body.style.overflow = 'hidden';
}

// Hide modal
function hideModal() {
    ownerModal.style.display = 'none';
    document.body.style.overflow = 'auto';
    clearForm();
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

// Show success message
function showSuccess(message) {
    // Create success message element if it doesn't exist
    let successMessage = document.getElementById('successMessage');
    if (!successMessage) {
        successMessage = document.createElement('div');
        successMessage.id = 'successMessage';
        successMessage.className = 'success-message';
        successMessage.innerHTML = `
            <i class="fas fa-check-circle"></i>
            <span id="successText"></span>
        `;
        document.querySelector('.main-content').appendChild(successMessage);
    }
    
    document.getElementById('successText').textContent = message;
    successMessage.style.display = 'flex';
    setTimeout(() => {
        successMessage.style.display = 'none';
    }, 3000);
}

// Get status text
function getStatusText(status) {
    const statusMap = {
        'active': 'Active',
        'inactive': 'Inactive',
        'suspended': 'Suspended'
    };
    return statusMap[status] || status;
}

// Format date
function formatDate(dateString) {
    if (!dateString) return 'Not set';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US');
}
