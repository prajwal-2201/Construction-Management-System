// Reminders management
document.addEventListener('DOMContentLoaded', () => {
    setupReminderHandlers();
});

function setupReminderHandlers() {
    // Add reminder button
    document.getElementById('addReminderBtn').addEventListener('click', () => {
        openNewReminderModal();
    });

    // Reminder form submission
    document.getElementById('reminderForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveReminder();
    });
}

async function loadRemindersData() {
    if (!window.currentProjectId()) {
        document.getElementById('remindersList').innerHTML = '<div class="empty-state"><p>Please select a project first</p></div>';
        return;
    }

    try {
        const reminders = await window.apiCall(`/reminders/project/${window.currentProjectId()}`);
        displayRemindersList(reminders);
    } catch (error) {
        console.error('Error loading reminders:', error);
    }
}

function displayRemindersList(reminders) {
    const container = document.getElementById('remindersList');
    
    if (!reminders || reminders.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No reminders added yet. Click "Add Reminder" to get started.</p></div>';
        return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let html = '';
    reminders.forEach(reminder => {
        const dueDate = new Date(reminder.due_date);
        dueDate.setHours(0, 0, 0, 0);
        const isOverdue = dueDate < today && !reminder.completed;
        const isCompleted = reminder.completed === 1;

        html += `
            <div class="reminder-item ${isOverdue ? 'overdue' : ''} ${isCompleted ? 'completed' : ''}">
                <div>
                    <h4>${reminder.title}</h4>
                    <p><strong>Type:</strong> ${reminder.type} | <strong>Due:</strong> ${window.formatDate(reminder.due_date)}</p>
                    ${reminder.description ? `<p>${reminder.description}</p>` : ''}
                </div>
                <div class="action-buttons">
                    ${!isCompleted ? `<button class="btn btn-success" onclick="markReminderComplete(${reminder.id})">Complete</button>` : ''}
                    <button class="btn btn-secondary" onclick="openEditReminderModal(${reminder.id})">Edit</button>
                    <button class="btn btn-danger" onclick="deleteReminder(${reminder.id})">Delete</button>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
}

function openNewReminderModal() {
    if (!window.currentProjectId()) {
        alert('Please select a project first');
        return;
    }

    document.getElementById('reminderModalTitle').textContent = 'Add Reminder';
    document.getElementById('reminderForm').reset();
    document.getElementById('reminderId').value = '';
    document.getElementById('reminderDueDate').valueAsDate = new Date();
    window.openModal('reminderModal');
}

async function openEditReminderModal(reminderId) {
    try {
        const reminder = await window.apiCall(`/reminders/${reminderId}`);
        
        document.getElementById('reminderModalTitle').textContent = 'Edit Reminder';
        document.getElementById('reminderId').value = reminder.id;
        document.getElementById('reminderType').value = reminder.type;
        document.getElementById('reminderTitle').value = reminder.title;
        document.getElementById('reminderDescription').value = reminder.description || '';
        document.getElementById('reminderDueDate').value = reminder.due_date;
        
        window.openModal('reminderModal');
    } catch (error) {
        console.error('Error loading reminder:', error);
    }
}

async function saveReminder() {
    const reminderId = document.getElementById('reminderId').value;
    const reminderData = {
        project_id: window.currentProjectId(),
        type: document.getElementById('reminderType').value,
        title: document.getElementById('reminderTitle').value,
        description: document.getElementById('reminderDescription').value,
        due_date: document.getElementById('reminderDueDate').value,
        completed: 0
    };

    try {
        if (reminderId) {
            await window.apiCall(`/reminders/${reminderId}`, 'PUT', reminderData);
        } else {
            await window.apiCall('/reminders', 'POST', reminderData);
        }
        
        window.closeModal('reminderModal');
        await loadRemindersData();
        alert('Reminder saved successfully!');
    } catch (error) {
        console.error('Error saving reminder:', error);
    }
}

async function markReminderComplete(reminderId) {
    try {
        const reminder = await window.apiCall(`/reminders/${reminderId}`);
        reminder.completed = 1;
        await window.apiCall(`/reminders/${reminderId}`, 'PUT', reminder);
        await loadRemindersData();
    } catch (error) {
        console.error('Error marking reminder complete:', error);
    }
}

async function deleteReminder(reminderId) {
    if (!confirm('Are you sure you want to delete this reminder?')) {
        return;
    }

    try {
        await window.apiCall(`/reminders/${reminderId}`, 'DELETE');
        await loadRemindersData();
        alert('Reminder deleted successfully!');
    } catch (error) {
        console.error('Error deleting reminder:', error);
    }
}

// Make functions available globally
window.loadRemindersData = loadRemindersData;
window.openEditReminderModal = openEditReminderModal;
window.markReminderComplete = markReminderComplete;
window.deleteReminder = deleteReminder;





