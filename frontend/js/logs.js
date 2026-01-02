// Work logs (daily/weekly)
document.addEventListener('DOMContentLoaded', () => {
    setupLogHandlers();
});

let allLogsData = [];

function setupLogHandlers() {
    document.getElementById('addLogBtn').addEventListener('click', () => {
        openNewLogModal();
    });

    document.getElementById('logForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveLog();
    });

    document.getElementById('logSearch').addEventListener('input', (e) => {
        filterLogs(e.target.value);
    });
}

async function loadLogsData() {
    if (!window.currentProjectId()) {
        document.getElementById('logsTable').innerHTML = '<div class="empty-state"><p>Please select a project first</p></div>';
        return;
    }

    try {
        const logs = await window.apiCall(`/work-logs/project/${window.currentProjectId()}`);
        allLogsData = logs;
        displayLogsTable(logs);
    } catch (error) {
        console.error('Error loading logs:', error);
    }
}

function filterLogs(searchTerm) {
    if (!searchTerm) {
        displayLogsTable(allLogsData);
        return;
    }
    const searchLower = searchTerm.toLowerCase();
    const filtered = allLogsData.filter(log =>
        log.period.toLowerCase().includes(searchLower) ||
        (log.note && log.note.toLowerCase().includes(searchLower)) ||
        log.date.includes(searchTerm)
    );
    displayLogsTable(filtered);
}

function displayLogsTable(logs) {
    const container = document.getElementById('logsTable');
    if (!logs || logs.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No logs added yet. Click "Add Work Log" to get started.</p></div>';
        return;
    }

    let html = `
        <table>
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Note</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
    `;

    logs.forEach(log => {
        const typeLabel = log.period === 'weekly' ? 'Weekly' : 'Daily';
        const typeBadge = log.period === 'weekly' ? 'badge-on-hold' : 'badge-active';
        html += `
            <tr>
                <td>${window.formatDate(log.date)}</td>
                <td><span class="badge ${typeBadge}">${typeLabel}</span></td>
                <td>${log.note}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-secondary" onclick="openEditLogModal(${log.id})">Edit</button>
                        <button class="btn btn-danger" onclick="deleteLog(${log.id})">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    });

    html += `
            </tbody>
        </table>
    `;

    container.innerHTML = html;
}

function openNewLogModal() {
    if (!window.currentProjectId()) {
        alert('Please select a project first');
        return;
    }
    document.getElementById('logModalTitle').textContent = 'Add Work Log';
    document.getElementById('logForm').reset();
    document.getElementById('logId').value = '';
    document.getElementById('logDate').valueAsDate = new Date();
    document.getElementById('logPeriod').value = 'daily';
    window.openModal('logModal');
}

async function openEditLogModal(logId) {
    try {
        const log = await window.apiCall(`/work-logs/${logId}`);
        document.getElementById('logModalTitle').textContent = 'Edit Work Log';
        document.getElementById('logId').value = log.id;
        document.getElementById('logPeriod').value = log.period;
        document.getElementById('logDate').value = log.date;
        document.getElementById('logNote').value = log.note;
        window.openModal('logModal');
    } catch (error) {
        console.error('Error loading log:', error);
    }
}

async function saveLog() {
    const logId = document.getElementById('logId').value;
    const logData = {
        project_id: window.currentProjectId(),
        period: document.getElementById('logPeriod').value,
        date: document.getElementById('logDate').value,
        note: document.getElementById('logNote').value
    };

    try {
        if (logId) {
            await window.apiCall(`/work-logs/${logId}`, 'PUT', logData);
        } else {
            await window.apiCall('/work-logs', 'POST', logData);
        }
        window.closeModal('logModal');
        await loadLogsData();
        alert('Log saved successfully!');
    } catch (error) {
        console.error('Error saving log:', error);
    }
}

async function deleteLog(logId) {
    if (!confirm('Are you sure you want to delete this log?')) return;
    try {
        await window.apiCall(`/work-logs/${logId}`, 'DELETE');
        await loadLogsData();
        alert('Log deleted successfully!');
    } catch (error) {
        console.error('Error deleting log:', error);
    }
}

// Expose
window.loadLogsData = loadLogsData;
window.openEditLogModal = openEditLogModal;
window.deleteLog = deleteLog;





