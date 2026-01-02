// Labour management
document.addEventListener('DOMContentLoaded', () => {
    setupLabourHandlers();
});

let allLabourData = [];

function setupLabourHandlers() {
    // Add labour button
    document.getElementById('addLabourBtn').addEventListener('click', () => {
        openNewLabourModal();
    });

    // Labour form submission
    document.getElementById('labourForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveLabour();
    });

    // Search functionality
    document.getElementById('labourSearch').addEventListener('input', (e) => {
        filterLabour(e.target.value);
    });

    // Auto-fill rate based on labour type
    document.getElementById('labourType').addEventListener('change', (e) => {
        const labourType = e.target.value;
        const rateInput = document.getElementById('ratePerDay');
        if (labourType === 'mason') {
            rateInput.value = 1100;
        } else if (labourType === 'helper') {
            rateInput.value = 700;
        }
        calculateLabourTotal();
    });

    // Auto-calculate total cost
    const daysInput = document.getElementById('labourDays');
    const rateInput = document.getElementById('ratePerDay');
    
    [daysInput, rateInput].forEach(input => {
        input.addEventListener('input', calculateLabourTotal);
    });
}

function calculateLabourTotal() {
    const days = parseFloat(document.getElementById('labourDays').value) || 0;
    const rate = parseFloat(document.getElementById('ratePerDay').value) || 0;
    // Total is calculated automatically on the backend
}

async function loadLabourData() {
    if (!window.currentProjectId()) {
        document.getElementById('labourTable').innerHTML = '<div class="empty-state"><p>Please select a project first</p></div>';
        return;
    }

    try {
        const labourEntries = await window.apiCall(`/labour/project/${window.currentProjectId()}`);
        allLabourData = labourEntries;
        displayLabourTable(labourEntries);
    } catch (error) {
        console.error('Error loading labour entries:', error);
    }
}

function displayLabourTable(labourEntries) {
    const container = document.getElementById('labourTable');
    
    if (!labourEntries || labourEntries.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No labour entries added yet. Click "Add Labour Entry" to get started.</p></div>';
        return;
    }

    let html = `
        <table>
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Worker Name</th>
                    <th>Type</th>
                    <th>Description</th>
                    <th>Days</th>
                    <th>Rate/Day</th>
                    <th>Total Cost</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
    `;

    let grandTotal = 0;

    labourEntries.forEach(entry => {
        grandTotal += parseFloat(entry.total_cost);
        const typeLabel = entry.labour_type === 'mason' ? 'Mason' : 'Helper';
        const typeBadge = entry.labour_type === 'mason' ? 'badge-active' : 'badge-on-hold';
        html += `
            <tr>
                <td>${window.formatDate(entry.date)}</td>
                <td>${entry.worker_name}</td>
                <td><span class="badge ${typeBadge}">${typeLabel}</span></td>
                <td>${entry.description || 'N/A'}</td>
                <td>${entry.days}</td>
                <td>${window.formatCurrency(entry.rate_per_day)}</td>
                <td><strong>${window.formatCurrency(entry.total_cost)}</strong></td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-secondary" onclick="openEditLabourModal(${entry.id})">Edit</button>
                        <button class="btn btn-danger" onclick="deleteLabour(${entry.id})">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    });

    html += `
            </tbody>
            <tfoot>
                <tr style="background: #f8f9fa; font-weight: bold;">
                    <td colspan="6" style="text-align: right;">Grand Total:</td>
                    <td>${window.formatCurrency(grandTotal)}</td>
                    <td></td>
                </tr>
            </tfoot>
        </table>
    `;

    container.innerHTML = html;
}

function openNewLabourModal() {
    if (!window.currentProjectId()) {
        alert('Please select a project first');
        return;
    }

    document.getElementById('labourModalTitle').textContent = 'Add Labour Entry';
    document.getElementById('labourForm').reset();
    document.getElementById('labourId').value = '';
    document.getElementById('labourDate').valueAsDate = new Date();
    document.getElementById('ratePerDay').value = '';
    window.openModal('labourModal');
}

async function openEditLabourModal(labourId) {
    try {
        const labour = await window.apiCall(`/labour/${labourId}`);
        
        document.getElementById('labourModalTitle').textContent = 'Edit Labour Entry';
        document.getElementById('labourId').value = labour.id;
        document.getElementById('workerName').value = labour.worker_name;
        document.getElementById('labourType').value = labour.labour_type;
        document.getElementById('workDescription').value = labour.description || '';
        document.getElementById('labourDays').value = labour.days;
        document.getElementById('ratePerDay').value = labour.rate_per_day;
        document.getElementById('labourDate').value = labour.date;
        
        window.openModal('labourModal');
    } catch (error) {
        console.error('Error loading labour entry:', error);
    }
}

async function saveLabour() {
    const labourId = document.getElementById('labourId').value;
    const labourData = {
        project_id: window.currentProjectId(),
        worker_name: document.getElementById('workerName').value,
        labour_type: document.getElementById('labourType').value,
        description: document.getElementById('workDescription').value,
        days: parseFloat(document.getElementById('labourDays').value),
        rate_per_day: parseFloat(document.getElementById('ratePerDay').value),
        date: document.getElementById('labourDate').value
    };

    try {
        if (labourId) {
            await window.apiCall(`/labour/${labourId}`, 'PUT', labourData);
        } else {
            await window.apiCall('/labour', 'POST', labourData);
        }
        
        window.closeModal('labourModal');
        await loadLabourData();
        await loadDashboard();
        alert('Labour entry saved successfully!');
    } catch (error) {
        console.error('Error saving labour entry:', error);
    }
}

async function deleteLabour(labourId) {
    if (!confirm('Are you sure you want to delete this labour entry?')) {
        return;
    }

    try {
        await window.apiCall(`/labour/${labourId}`, 'DELETE');
        await loadLabourData();
        await loadDashboard();
        alert('Labour entry deleted successfully!');
    } catch (error) {
        console.error('Error deleting labour entry:', error);
    }
}

// Make functions available globally
window.loadLabourData = loadLabourData;
window.openEditLabourModal = openEditLabourModal;
window.deleteLabour = deleteLabour;
