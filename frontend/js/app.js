const API_BASE_URL = 'http://localhost:3000/api';

let currentProjectId = null;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    initializeTabs();
    loadProjects();
    setupModals();
});

// Tab navigation
function initializeTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    const tabContents = document.querySelectorAll('.tab-content');

    tabButtons.forEach(button => {
        button.addEventListener('click', () => {
            const targetTab = button.getAttribute('data-tab');
            
            // Remove active class from all tabs
            tabButtons.forEach(btn => btn.classList.remove('active'));
            tabContents.forEach(content => content.classList.remove('active'));
            
            // Add active class to clicked tab
            button.classList.add('active');
            document.getElementById(targetTab).classList.add('active');
            
            // Load data for the active tab
            loadTabData(targetTab);
        });
    });
}

function loadTabData(tabName) {
    if (!currentProjectId && tabName !== 'dashboard') {
        const tabContent = document.getElementById(tabName);
        if (tabContent) {
            const firstChild = tabContent.querySelector('.data-table, .reminders-list, .reports-content');
            if (firstChild) {
                firstChild.innerHTML = '<div class="empty-state"><p>Please select a project first</p></div>';
            }
        }
        return;
    }

    try {
        switch(tabName) {
            case 'dashboard':
                loadDashboard();
                break;
            case 'materials':
                loadMaterials();
                break;
            case 'labour':
                loadLabour();
                break;
            case 'payments':
                loadPayments();
                break;
            case 'expenses':
                loadExpenses();
                break;
            case 'logs':
                loadLogs();
                break;
            case 'weekly-reports':
                loadWeeklyReports();
                break;
            case 'reports':
                loadReports();
                break;
            case 'reminders':
                loadReminders();
                break;
        }
    } catch (error) {
        console.error(`Error loading ${tabName}:`, error);
    }
}

// Modal setup
function setupModals() {
    const modals = document.querySelectorAll('.modal');
    const closeButtons = document.querySelectorAll('.close');

    closeButtons.forEach(button => {
        button.addEventListener('click', function() {
            const modal = this.closest('.modal');
            modal.style.display = 'none';
        });
    });

    window.addEventListener('click', (event) => {
        modals.forEach(modal => {
            if (event.target === modal) {
                modal.style.display = 'none';
            }
        });
    });
}

function openModal(modalId) {
    document.getElementById(modalId).style.display = 'block';
}

function closeModal(modalId) {
    document.getElementById(modalId).style.display = 'none';
}

// API helper functions
async function apiCall(endpoint, method = 'GET', data = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json'
        }
    };

    if (data) {
        options.body = JSON.stringify(data);
    }

    try {
        const response = await fetch(`${API_BASE_URL}${endpoint}`, options);
        
        // Handle non-JSON responses
        let result;
        const contentType = response.headers.get('content-type');
        if (contentType && contentType.includes('application/json')) {
            result = await response.json();
        } else {
            const text = await response.text();
            throw new Error(text || 'An error occurred');
        }
        
        if (!response.ok) {
            throw new Error(result.error || `Server error: ${response.status}`);
        }
        
        return result;
    } catch (error) {
        console.error('API Error:', error);
        
        // Check if it's a network error
        if (error.message === 'Failed to fetch' || error.message.includes('NetworkError')) {
            alert('Cannot connect to server. Please make sure the server is running on http://localhost:3000');
        } else {
            alert('Error: ' + error.message);
        }
        throw error;
    }
}

// Format currency
function formatCurrency(amount) {
    return '₹' + parseFloat(amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// Format date
function formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN');
}

// Load dashboard
async function loadDashboard() {
    await loadAllProjectsSummary();
    if (currentProjectId) {
        await loadProjectSummary();
    }
}

async function loadAllProjectsSummary() {
    try {
        const data = await apiCall('/reports/all-projects');
        displayAllProjectsTable(data.projects);
    } catch (error) {
        console.error('Error loading projects summary:', error);
    }
}

function displayAllProjectsTable(projects) {
    const container = document.getElementById('allProjectsTable');
    
    if (!projects || projects.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No projects found. Create your first project to get started.</p></div>';
        return;
    }

    let html = `
        <table>
            <thead>
                <tr>
                    <th>Project Name</th>
                    <th>Owner</th>
                    <th>Status</th>
                    <th>Materials Cost</th>
                    <th>Labour Cost</th>
                    <th>Total Cost</th>
                    <th>Payments</th>
                    <th>Profit/Loss</th>
                </tr>
            </thead>
            <tbody>
    `;

    projects.forEach(project => {
        const profitClass = project.profit >= 0 ? 'text-success' : 'text-danger';
        const paymentsReceived = project.paymentsFromOwner || project.paymentsTotal || 0;
        html += `
            <tr>
                <td><strong>${project.name}</strong></td>
                <td>${project.owner_name}</td>
                <td><span class="badge badge-${project.status}">${project.status}</span></td>
                <td>${formatCurrency(project.materialsTotal)}</td>
                <td>${formatCurrency(project.labourTotal)}</td>
                <td>${formatCurrency(project.totalCost)}</td>
                <td>${formatCurrency(paymentsReceived)}</td>
                <td class="${profitClass}">${formatCurrency(project.profit)}</td>
            </tr>
        `;
    });

    html += '</tbody></table>';
    container.innerHTML = html;
}

async function loadProjectSummary() {
    try {
        const summary = await apiCall(`/reports/project/${currentProjectId}/summary`);
        displayProjectSummary(summary);
    } catch (error) {
        console.error('Error loading project summary:', error);
    }
}

function displayProjectSummary(summary) {
    const container = document.getElementById('projectSummary');
    const project = summary.project;
    
    const estimatedMin = project.estimated_cost_min ? parseFloat(project.estimated_cost_min) : null;
    const estimatedMax = project.estimated_cost_max ? parseFloat(project.estimated_cost_max) : null;
    const estimatedCost = project.estimated_cost ? parseFloat(project.estimated_cost) : null;
    const actualCost = summary.totalCost || 0;
    const costDifference = estimatedCost ? (actualCost - estimatedCost) : null;
    const costStatus = costDifference !== null ? (costDifference > 0 ? 'Over Budget' : 'Under Budget') : '';
    
    const floorsLabel = project.floors || 'G';
    const sqftLabel = project.square_feet ? `${project.square_feet} sqft` : 'N/A';
    const agreed = project.agreed_amount ? formatCurrency(project.agreed_amount) : 'Not set';
    
    container.innerHTML = `
        <div>
            <h4>${project.name}</h4>
            <p><strong>Owner:</strong> ${project.owner_name}</p>
            <p><strong>Address:</strong> ${project.address || 'N/A'}</p>
            <p><strong>Status:</strong> ${project.status}</p>
            <p><strong>Start Date:</strong> ${formatDate(project.start_date)}</p>
            <p><strong>Area:</strong> ${sqftLabel} | <strong>Floors:</strong> ${floorsLabel}</p>
            ${estimatedCost ? `
                <p><strong>Estimate Range:</strong> ${estimatedMin ? formatCurrency(estimatedMin) : ''} - ${estimatedMax ? formatCurrency(estimatedMax) : ''}</p>
                <p><strong>Estimated Cost (mid):</strong> ${formatCurrency(estimatedCost)}</p>
                <p><strong>Actual Cost:</strong> ${formatCurrency(actualCost)}</p>
                <p><strong>${costStatus}:</strong> <span class="${costDifference > 0 ? 'text-danger' : 'text-success'}">${formatCurrency(Math.abs(costDifference))}</span></p>
            ` : '<p style="color: #e67e22;"><strong>⚠ Estimated cost not set</strong></p>'}
            <p><strong>Agreed Amount with Owner:</strong> ${agreed}</p>
        </div>
    `;

    document.getElementById('totalMaterials').textContent = formatCurrency(summary.materialsTotal);
    document.getElementById('totalLabour').textContent = formatCurrency(summary.labourTotal);
    const paymentsDisplay = summary.paymentsFromOwner || summary.paymentsTotal || 0;
    document.getElementById('totalPayments').textContent = formatCurrency(paymentsDisplay);
    
    const profitLoss = summary.profit;
    const profitElement = document.getElementById('profitLoss');
    profitElement.textContent = formatCurrency(profitLoss);
    profitElement.className = profitLoss >= 0 ? 'stat-value text-success' : 'stat-value text-danger';
}

// Load functions for other tabs (will be implemented in respective files)
function loadMaterials() {
    if (typeof window.loadMaterialsData === 'function') {
        window.loadMaterialsData();
    }
}

function loadLabour() {
    if (typeof window.loadLabourData === 'function') {
        window.loadLabourData();
    }
}

function loadPayments() {
    if (typeof window.loadPaymentsData === 'function') {
        window.loadPaymentsData();
    }
}

function loadReports() {
    if (typeof window.loadReportsData === 'function') {
        window.loadReportsData();
    }
}

function loadExpenses() {
    if (typeof window.loadExpensesData === 'function') {
        window.loadExpensesData();
    }
}

function loadWeeklyReports() {
    if (typeof window.loadWeeklyReportsData === 'function') {
        window.loadWeeklyReportsData();
    }
}

function loadLogs() {
    if (typeof window.loadLogsData === 'function') {
        window.loadLogsData();
    }
}

function loadReminders() {
    if (typeof window.loadRemindersData === 'function') {
        window.loadRemindersData();
    }
}

// Make functions available globally
window.apiCall = apiCall;
window.formatCurrency = formatCurrency;
window.formatDate = formatDate;
window.openModal = openModal;
window.closeModal = closeModal;
window.currentProjectId = () => currentProjectId;
window.setCurrentProjectId = (id) => {
    currentProjectId = id;
    loadDashboard();
};

