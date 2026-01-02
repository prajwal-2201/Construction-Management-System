// Payments management
document.addEventListener('DOMContentLoaded', () => {
    setupPaymentHandlers();
});

let allPaymentsData = [];

function setupPaymentHandlers() {
    // Add payment button
    document.getElementById('addPaymentBtn').addEventListener('click', () => {
        openNewPaymentModal();
    });

    // Payment form submission
    document.getElementById('paymentForm').addEventListener('submit', async (e) => {
        e.preventDefault();
        await savePayment();
    });

    // Search functionality
    document.getElementById('paymentSearch').addEventListener('input', (e) => {
        filterPayments(e.target.value);
    });
}

async function loadPaymentsData() {
    if (!window.currentProjectId()) {
        document.getElementById('paymentsTable').innerHTML = '<div class="empty-state"><p>Please select a project first</p></div>';
        return;
    }

    try {
        const payments = await window.apiCall(`/payments/project/${window.currentProjectId()}`);
        allPaymentsData = payments;
        displayPaymentsTable(payments);
    } catch (error) {
        console.error('Error loading payments:', error);
    }
}

function filterPayments(searchTerm) {
    if (!searchTerm) {
        displayPaymentsTable(allPaymentsData);
        return;
    }

    const filtered = allPaymentsData.filter(payment => {
        const searchLower = searchTerm.toLowerCase();
        return (
            (payment.payment_method && payment.payment_method.toLowerCase().includes(searchLower)) ||
            (payment.description && payment.description.toLowerCase().includes(searchLower)) ||
            (payment.payment_type && payment.payment_type.toLowerCase().includes(searchLower)) ||
            payment.amount.toString().includes(searchTerm)
        );
    });

    displayPaymentsTable(filtered);
}

function displayPaymentsTable(payments) {
    const container = document.getElementById('paymentsTable');
    
    if (!payments || payments.length === 0) {
        container.innerHTML = '<div class="empty-state"><p>No payments recorded yet. Click "Add Payment" to get started.</p></div>';
        return;
    }

    // Separate payments by type
    const fromOwnerPayments = payments.filter(p => p.payment_type === 'from_owner' || !p.payment_type);
    const toLabourPayments = payments.filter(p => p.payment_type === 'to_labour');
    
    let fromOwnerTotal = fromOwnerPayments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
    let toLabourTotal = toLabourPayments.reduce((sum, p) => sum + parseFloat(p.amount), 0);
    let grandTotal = fromOwnerTotal - toLabourTotal; // Net cash flow

    let html = `
        <table>
            <thead>
                <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Amount</th>
                    <th>Payment Method</th>
                    <th>Description</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
    `;

    payments.forEach(payment => {
        const paymentType = payment.payment_type || 'from_owner';
        const typeLabel = paymentType === 'from_owner' ? 'From Owner' : 'To Labour';
        const typeClass = paymentType === 'from_owner' ? 'text-success' : 'text-danger';
        const typeBadge = paymentType === 'from_owner' ? 'badge-active' : 'badge-on-hold';
        
        html += `
            <tr>
                <td>${window.formatDate(payment.date)}</td>
                <td><span class="badge ${typeBadge}">${typeLabel}</span></td>
                <td class="${typeClass}"><strong>${paymentType === 'from_owner' ? '+' : '-'}${window.formatCurrency(payment.amount)}</strong></td>
                <td>${payment.payment_method || 'N/A'}</td>
                <td>${payment.description || 'N/A'}</td>
                <td>
                    <div class="action-buttons">
                        <button class="btn btn-secondary" onclick="openEditPaymentModal(${payment.id})">Edit</button>
                        <button class="btn btn-danger" onclick="deletePayment(${payment.id})">Delete</button>
                    </div>
                </td>
            </tr>
        `;
    });

    html += `
            </tbody>
            <tfoot>
                <tr style="background: #e8f5e9;">
                    <td colspan="2" style="text-align: right;"><strong>From Owner (Income):</strong></td>
                    <td><strong class="text-success">${window.formatCurrency(fromOwnerTotal)}</strong></td>
                    <td colspan="3"></td>
                </tr>
                <tr style="background: #ffebee;">
                    <td colspan="2" style="text-align: right;"><strong>To Labour (Expense):</strong></td>
                    <td><strong class="text-danger">${window.formatCurrency(toLabourTotal)}</strong></td>
                    <td colspan="3"></td>
                </tr>
                <tr style="background: #f8f9fa; font-weight: bold;">
                    <td colspan="2" style="text-align: right;"><strong>Net Cash Flow:</strong></td>
                    <td class="${grandTotal >= 0 ? 'text-success' : 'text-danger'}"><strong>${window.formatCurrency(grandTotal)}</strong></td>
                    <td colspan="3"></td>
                </tr>
            </tfoot>
        </table>
    `;

    container.innerHTML = html;
}

function openNewPaymentModal() {
    if (!window.currentProjectId()) {
        alert('Please select a project first');
        return;
    }

    document.getElementById('paymentModalTitle').textContent = 'Add Payment';
    document.getElementById('paymentForm').reset();
    document.getElementById('paymentId').value = '';
    document.getElementById('paymentDate').valueAsDate = new Date();
    document.getElementById('paymentType').value = 'from_owner';
    window.openModal('paymentModal');
}

async function openEditPaymentModal(paymentId) {
    try {
        const payment = await window.apiCall(`/payments/${paymentId}`);
        
        document.getElementById('paymentModalTitle').textContent = 'Edit Payment';
        document.getElementById('paymentId').value = payment.id;
        document.getElementById('paymentAmount').value = payment.amount;
        document.getElementById('paymentDate').value = payment.date;
        document.getElementById('paymentMethod').value = payment.payment_method || '';
        document.getElementById('paymentType').value = payment.payment_type || 'from_owner';
        document.getElementById('paymentDescription').value = payment.description || '';
        
        window.openModal('paymentModal');
    } catch (error) {
        console.error('Error loading payment:', error);
    }
}

async function savePayment() {
    const paymentId = document.getElementById('paymentId').value;
    const paymentData = {
        project_id: window.currentProjectId(),
        amount: parseFloat(document.getElementById('paymentAmount').value),
        date: document.getElementById('paymentDate').value,
        payment_method: document.getElementById('paymentMethod').value,
        payment_type: document.getElementById('paymentType').value,
        description: document.getElementById('paymentDescription').value
    };

    try {
        if (paymentId) {
            await window.apiCall(`/payments/${paymentId}`, 'PUT', paymentData);
        } else {
            await window.apiCall('/payments', 'POST', paymentData);
        }
        
        window.closeModal('paymentModal');
        await loadPaymentsData();
        await loadDashboard();
        alert('Payment saved successfully!');
    } catch (error) {
        console.error('Error saving payment:', error);
    }
}

async function deletePayment(paymentId) {
    if (!confirm('Are you sure you want to delete this payment entry?')) {
        return;
    }

    try {
        await window.apiCall(`/payments/${paymentId}`, 'DELETE');
        await loadPaymentsData();
        await loadDashboard();
        alert('Payment deleted successfully!');
    } catch (error) {
        console.error('Error deleting payment:', error);
    }
}

// Make functions available globally
window.loadPaymentsData = loadPaymentsData;
window.openEditPaymentModal = openEditPaymentModal;
window.deletePayment = deletePayment;
