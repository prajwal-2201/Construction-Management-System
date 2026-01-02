// Expenses management
document.addEventListener('DOMContentLoaded', () => {
    setupExpenseHandlers();
});

let allExpensesData = [];

function setupExpenseHandlers() {
    // Add expense button
    document.getElementById('addExpenseBtn').addEventListener('click', () => {
        openNewExpenseModal();
    });

    // Expense form submission
    document.getElementById('expenseForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await saveExpense();
    });

    // Search functionality
    document.getElementById('expenseSearch').addEventListener('input', (e) => {
        filterExpenses(e.target.value);
    });
}

async function loadExpensesData() {
    if (!window.currentProjectId()) {
        document.getElementById('expensesTable').innerHTML = '<div class="empty-state"><p>Please select a project first</p></div>';
        return;
    }

    try {
        const expenses = await window.apiCall(`/expenses/project/${window.currentProjectId()}`);
        allExpensesData = expenses;
        displayExpensesTable(expenses);
    } catch (error) {
        console.error('Error loading expenses:', error);
    }
}

function filterExpenses(searchTerm) {
    if (!searchTerm) {
        displayExpensesTable(allExpensesData);
        return;
    }

    const filtered = allExpensesData.filter(expense => {
        const searchLower = searchTerm.toLowerCase();
        return (
            expense.expense_type.toLowerCase().includes(searchLower) ||
            (expense.description && expense.description.toLowerCase().includes(searchLower)) ||
            expense.amount.toString().includes(searchTerm)
        );
    });

    displayExpensesTable(filtered);
}

function displayExpensesTable(expenses) {
    const container = document.getElementById('expensesTable');
    
    if (!expenses || expenses.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No expenses added yet. Click "Add Expense" to get started.</p></div>';
        return;
    }

    // Separate expenses by type
    const foodExpenses = expenses.filter(e => e.expense_type === 'food');
    const transportExpenses = expenses.filter(e => e.expense_type === 'transport');
    
    const foodTotal = foodExpenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
    const transportTotal = transportExpenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);
    const grandTotal = foodTotal + transportTotal;

    let html = `
        <table>
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Description</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
    `;

    expenses.forEach(expense => {
        const typeLabel = expense.expense_type === 'food' ? 'Food' : 'Transport';
        const typeBadge = expense.expense_type === 'food' ? 'badge-active' : 'badge-on-hold';
        
        html += `
            <tr>
                <td>${window.formatDate(expense.date)}</td>
                <td><span class="badge ${typeBadge}">${typeLabel}</span></td>
                <td><strong>${window.formatCurrency(expense.amount)}</strong></td>
                <td>${expense.description || 'N/A'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-secondary" onclick="openEditExpenseModal(${expense.id})">Edit</button>
                        <button class="btn btn-danger" onclick="deleteExpense(${expense.id})">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    });

    html += `
            </tbody>
            <tfoot>
                <tr style="background: #e8f5e9;">
                    <td colspan="2" style="text-align: right;"><strong>Food Total:</strong></td>
                    <td><strong>${window.formatCurrency(foodTotal)}</strong></td>
                    <td colspan="2"></td>
                </tr>
                <tr style="background: #fff3e0;">
                    <td colspan="2" style="text-align: right;"><strong>Transport Total:</strong></td>
                    <td><strong>${window.formatCurrency(transportTotal)}</strong></td>
                    <td colspan="2"></td>
                </tr>
                <tr style="background: #f8f9fa; font-weight: bold;">
                    <td colspan="2" style="text-align: right;"><strong>Grand Total:</strong></td>
                    <td><strong>${window.formatCurrency(grandTotal)}</strong></td>
                    <td colspan="2"></td>
                </tr>
            </tfoot>
        </table>
    `;

    container.innerHTML = html;
}

function openNewExpenseModal() {
    if (!window.currentProjectId()) {
        alert('Please select a project first');
        return;
    }

    document.getElementById('expenseModalTitle').textContent = 'Add Expense';
    document.getElementById('expenseForm').reset();
    document.getElementById('expenseId').value = '';
    document.getElementById('expenseDate').valueAsDate = new Date();
    window.openModal('expenseModal');
}

async function openEditExpenseModal(expenseId) {
    try {
        const expense = await window.apiCall(`/expenses/${expenseId}`);
        
        document.getElementById('expenseModalTitle').textContent = 'Edit Expense';
        document.getElementById('expenseId').value = expense.id;
        document.getElementById('expenseType').value = expense.expense_type;
        document.getElementById('expenseAmount').value = expense.amount;
        document.getElementById('expenseDate').value = expense.date;
        document.getElementById('expenseDescription').value = expense.description || '';
        
        window.openModal('expenseModal');
    } catch (error) {
        console.error('Error loading expense:', error);
    }
}

async function saveExpense() {
    const expenseId = document.getElementById('expenseId').value;
    const expenseData = {
        project_id: window.currentProjectId(),
        expense_type: document.getElementById('expenseType').value,
        amount: parseFloat(document.getElementById('expenseAmount').value),
        date: document.getElementById('expenseDate').value,
        description: document.getElementById('expenseDescription').value
    };

    try {
        if (expenseId) {
            await window.apiCall(`/expenses/${expenseId}`, 'PUT', expenseData);
        } else {
            await window.apiCall('/expenses', 'POST', expenseData);
        }
        
        window.closeModal('expenseModal');
        await loadExpensesData();
        await loadDashboard();
        alert('Expense saved successfully!');
    } catch (error) {
        console.error('Error saving expense:', error);
    }
}

async function deleteExpense(expenseId) {
    if (!confirm('Are you sure you want to delete this expense entry?')) {
        return;
    }

    try {
        await window.apiCall(`/expenses/${expenseId}`, 'DELETE');
        await loadExpensesData();
        await loadDashboard();
        alert('Expense deleted successfully!');
    } catch (error) {
        console.error('Error deleting expense:', error);
    }
}

// Make functions available globally
window.loadExpensesData = loadExpensesData;
window.openEditExpenseModal = openEditExpenseModal;
window.deleteExpense = deleteExpense;





