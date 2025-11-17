// Authentication state
let authToken = localStorage.getItem('adminToken');

// DOM Elements
const loginSection = document.getElementById('loginSection');
const dashboardSection = document.getElementById('dashboardSection');
const loginForm = document.getElementById('loginForm');
const loginError = document.getElementById('loginError');
const logoutBtn = document.getElementById('logoutBtn');

// Modal elements
const createKeyModal = document.getElementById('createKeyModal');
const showKeyModal = document.getElementById('showKeyModal');
const createKeyBtn = document.getElementById('createKeyBtn');
const createKeyForm = document.getElementById('createKeyForm');
const cancelCreateBtn = document.getElementById('cancelCreateBtn');

// Check authentication on load
if (authToken) {
    showDashboard();
} else {
    showLogin();
}

// Login form submission
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(loginForm);
    const credentials = {
        username: formData.get('username'),
        password: formData.get('password')
    };

    try {
        const response = await fetch('/api/admin/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(credentials)
        });

        const data = await response.json();

        if (data.success) {
            authToken = data.data.token;
            localStorage.setItem('adminToken', authToken);
            showDashboard();
        } else {
            showError(data.error || 'Login failed');
        }
    } catch (error) {
        showError('Network error. Please try again.');
    }
});

// Logout
logoutBtn.addEventListener('click', () => {
    authToken = null;
    localStorage.removeItem('adminToken');
    showLogin();
});

// Create API Key Modal
createKeyBtn.addEventListener('click', () => {
    createKeyModal.style.display = 'flex';
});

cancelCreateBtn.addEventListener('click', () => {
    createKeyModal.style.display = 'none';
    createKeyForm.reset();
});

// Close modals
document.querySelectorAll('.close').forEach(closeBtn => {
    closeBtn.addEventListener('click', () => {
        createKeyModal.style.display = 'none';
        showKeyModal.style.display = 'none';
    });
});

// Create API Key Form
createKeyForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(createKeyForm);

    const payload = {
        projectName: formData.get('projectName'),
        maxStorage: parseInt(formData.get('maxStorage')) * 1024 * 1024, // Convert MB to bytes
        maxFiles: parseInt(formData.get('maxFiles'))
    };

    try {
        const response = await fetch('/api/keys/create', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify(payload)
        });

        const data = await response.json();

        if (data.success) {
            createKeyModal.style.display = 'none';
            createKeyForm.reset();

            // Show the new API key
            document.getElementById('newApiKey').textContent = data.data.apiKey;
            showKeyModal.style.display = 'flex';

            // Refresh the API keys list
            loadApiKeys();
            loadStatistics();
        } else {
            alert('Error creating API key: ' + data.error);
        }
    } catch (error) {
        alert('Network error. Please try again.');
    }
});

// Copy API Key to clipboard
document.getElementById('copyKeyBtn').addEventListener('click', () => {
    const apiKey = document.getElementById('newApiKey').textContent;
    navigator.clipboard.writeText(apiKey).then(() => {
        const btn = document.getElementById('copyKeyBtn');
        btn.textContent = 'Copied!';
        setTimeout(() => {
            btn.textContent = 'Copy to Clipboard';
        }, 2000);
    });
});

// Show/Hide sections
function showLogin() {
    loginSection.style.display = 'block';
    dashboardSection.style.display = 'none';
}

function showDashboard() {
    loginSection.style.display = 'none';
    dashboardSection.style.display = 'block';
    loadStatistics();
    loadApiKeys();
    loadRecentFiles();
}

function showError(message) {
    loginError.textContent = message;
    loginError.style.display = 'block';
}

// Load statistics
async function loadStatistics() {
    try {
        const response = await fetch('/api/admin/stats', {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const data = await response.json();

        if (data.success) {
            document.getElementById('totalApiKeys').textContent = data.data.totalApiKeys;
            document.getElementById('totalFiles').textContent = data.data.totalFiles;
            document.getElementById('totalStorage').textContent = data.data.totalStorageFormatted;
            document.getElementById('activeKeys').textContent = data.data.activeKeys;
        }
    } catch (error) {
        console.error('Error loading statistics:', error);
    }
}

// Load API Keys
async function loadApiKeys() {
    try {
        const response = await fetch('/api/admin/api-keys', {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const data = await response.json();

        if (data.success) {
            renderApiKeys(data.data);
        }
    } catch (error) {
        console.error('Error loading API keys:', error);
    }
}

function renderApiKeys(apiKeys) {
    const tbody = document.getElementById('apiKeysBody');

    if (apiKeys.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="loading">No API keys found</td></tr>';
        return;
    }

    tbody.innerHTML = apiKeys.map(key => {
        const storagePercent = Math.round((key.current_storage / key.max_storage) * 100);
        const progressClass = storagePercent > 80 ? 'danger' : storagePercent > 60 ? 'warning' : '';

        return `
            <tr>
                <td><strong>${key.project_name}</strong></td>
                <td><span class="api-key-text">${key.api_key.substring(0, 20)}...</span></td>
                <td>${key.current_files} / ${key.max_files}</td>
                <td>${formatBytes(key.current_storage)}</td>
                <td>
                    <div>${formatBytes(key.max_storage)}</div>
                    <div class="progress-bar">
                        <div class="progress-fill ${progressClass}" style="width: ${storagePercent}%"></div>
                    </div>
                </td>
                <td>
                    <span class="status-badge ${key.is_active ? 'status-active' : 'status-inactive'}">
                        ${key.is_active ? 'Active' : 'Inactive'}
                    </span>
                </td>
                <td>${new Date(key.created_at).toLocaleDateString()}</td>
                <td>
                    ${key.is_active
                        ? `<button class="btn btn-danger" onclick="revokeKey('${key.api_key}')">Revoke</button>`
                        : '<span>Revoked</span>'
                    }
                </td>
            </tr>
        `;
    }).join('');
}

// Load recent files
async function loadRecentFiles() {
    try {
        const response = await fetch('/api/admin/recent-files', {
            headers: { 'Authorization': `Bearer ${authToken}` }
        });

        const data = await response.json();

        if (data.success) {
            renderRecentFiles(data.data);
        }
    } catch (error) {
        console.error('Error loading recent files:', error);
    }
}

function renderRecentFiles(files) {
    const tbody = document.getElementById('recentFilesBody');

    if (files.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="loading">No files found</td></tr>';
        return;
    }

    tbody.innerHTML = files.map(file => `
        <tr>
            <td><strong>${file.original_name}</strong></td>
            <td>${file.project_name}</td>
            <td>${file.mime_type}</td>
            <td>${formatBytes(file.file_size)}</td>
            <td>${new Date(file.uploaded_at).toLocaleString()}</td>
            <td>
                <a href="/api/files/${file.file_id}" target="_blank" class="btn btn-success">View</a>
            </td>
        </tr>
    `).join('');
}

// Revoke API Key
async function revokeKey(apiKey) {
    if (!confirm('Are you sure you want to revoke this API key? This action cannot be undone.')) {
        return;
    }

    try {
        const response = await fetch('/api/keys/revoke', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${authToken}`
            },
            body: JSON.stringify({ apiKey })
        });

        const data = await response.json();

        if (data.success) {
            alert('API key revoked successfully');
            loadApiKeys();
            loadStatistics();
        } else {
            alert('Error revoking API key: ' + data.error);
        }
    } catch (error) {
        alert('Network error. Please try again.');
    }
}

// Utility function
function formatBytes(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

// Refresh files button
document.getElementById('refreshFilesBtn').addEventListener('click', loadRecentFiles);
