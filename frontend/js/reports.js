// Reports and invoices
document.addEventListener('DOMContentLoaded', () => {
    setupReportHandlers();
});

function setupReportHandlers() {
    document.getElementById('generateReportBtn').addEventListener('click', generateReport);
    document.getElementById('generateInvoiceBtn').addEventListener('click', generateInvoice);
    document.getElementById('exportDataBtn').addEventListener('click', exportData);
}

async function loadReportsData() {
    if (!window.currentProjectId()) {
        document.getElementById('reportsContent').innerHTML = '<div class="empty-state"><p>Please select a project first</p></div>';
        return;
    }

    try {
        const summary = await window.apiCall(`/reports/project/${window.currentProjectId()}/summary`);
        displayReportSummary(summary);
    } catch (error) {
        console.error('Error loading report data:', error);
    }
}

function displayReportSummary(summary) {
    const container = document.getElementById('reportsContent');
    const project = summary.project;
    
    const html = `
        <div class="report-summary">
            <h3>Project Report: ${project.name}</h3>
            <div class="report-section">
                <h4>Project Details</h4>
                <table class="report-table">
                    <tr>
                        <td><strong>Owner:</strong></td>
                        <td>${project.owner_name}</td>
                    </tr>
                    <tr>
                        <td><strong>Address:</strong></td>
                        <td>${project.address || 'N/A'}</td>
                    </tr>
                    <tr>
                        <td><strong>Status:</strong></td>
                        <td>${project.status}</td>
                    </tr>
                    <tr>
                        <td><strong>Start Date:</strong></td>
                        <td>${window.formatDate(project.start_date)}</td>
                    </tr>
                </table>
            </div>
            
            <div class="report-section">
                <h4>Financial Summary</h4>
                <table class="report-table">
                    <tr>
                        <td><strong>Total Materials Cost:</strong></td>
                        <td>${window.formatCurrency(summary.materialsTotal)}</td>
                    </tr>
                    <tr>
                        <td><strong>Total Labour Cost:</strong></td>
                        <td>${window.formatCurrency(summary.labourTotal)}</td>
                    </tr>
                    <tr>
                        <td><strong>Total Project Cost:</strong></td>
                        <td><strong>${window.formatCurrency(summary.totalCost)}</strong></td>
                    </tr>
                    <tr>
                        <td><strong>Payments from Owner:</strong></td>
                        <td class="text-success">${window.formatCurrency(summary.paymentsFromOwner || summary.paymentsTotal || 0)}</td>
                    </tr>
                    ${summary.paymentsToLabour ? `
                    <tr>
                        <td><strong>Payments to Labour:</strong></td>
                        <td class="text-danger">${window.formatCurrency(summary.paymentsToLabour)}</td>
                    </tr>
                    ` : ''}
                    <tr>
                        <td><strong>Net Payments:</strong></td>
                        <td>${window.formatCurrency(summary.netPayments || (summary.paymentsFromOwner || summary.paymentsTotal || 0))}</td>
                    </tr>
                    <tr>
                        <td><strong>Balance:</strong></td>
                        <td class="${summary.balance >= 0 ? 'text-danger' : 'text-success'}">
                            <strong>${window.formatCurrency(summary.balance)}</strong>
                        </td>
                    </tr>
                    <tr>
                        <td><strong>Profit/Loss:</strong></td>
                        <td class="${summary.profit >= 0 ? 'text-success' : 'text-danger'}">
                            <strong>${window.formatCurrency(summary.profit)}</strong>
                        </td>
                    </tr>
                </table>
            </div>
        </div>
    `;
    
    container.innerHTML = html;
}

async function generateReport() {
    if (!window.currentProjectId()) {
        alert('Please select a project first');
        return;
    }

    try {
        const summary = await window.apiCall(`/reports/project/${window.currentProjectId()}/summary`);
        
        // Get detailed data
        const materials = await window.apiCall(`/materials/project/${window.currentProjectId()}`);
        const labour = await window.apiCall(`/labour/project/${window.currentProjectId()}`);
        const payments = await window.apiCall(`/payments/project/${window.currentProjectId()}`);
        
        // Create printable report
        const reportWindow = window.open('', '_blank');
        reportWindow.document.write(`
            <html>
                <head>
                    <title>Project Report - ${summary.project.name}</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 20px; }
                        h1 { color: #2c3e50; }
                        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                        th { background-color: #2c3e50; color: white; }
                        .summary { background: #f8f9fa; padding: 15px; margin: 20px 0; }
                        .total { font-weight: bold; }
                    </style>
                </head>
                <body>
                    <h1>Project Report: ${summary.project.name}</h1>
                    <div class="summary">
                        <h2>Project Details</h2>
                        <p><strong>Owner:</strong> ${summary.project.owner_name}</p>
                        <p><strong>Address:</strong> ${summary.project.address || 'N/A'}</p>
                        <p><strong>Status:</strong> ${summary.project.status}</p>
                        <p><strong>Start Date:</strong> ${window.formatDate(summary.project.start_date)}</p>
                    </div>
                    
                    <h2>Materials</h2>
                    <table>
                        <tr><th>Date</th><th>Name</th><th>Quantity</th><th>Unit</th><th>Unit Price</th><th>Total</th></tr>
                        ${materials.map(m => `
                            <tr>
                                <td>${window.formatDate(m.date)}</td>
                                <td>${m.name}</td>
                                <td>${m.quantity}</td>
                                <td>${m.unit}</td>
                                <td>${window.formatCurrency(m.unit_price)}</td>
                                <td>${window.formatCurrency(m.total_cost)}</td>
                            </tr>
                        `).join('')}
                        <tr class="total">
                            <td colspan="5">Total Materials Cost:</td>
                            <td>${window.formatCurrency(summary.materialsTotal)}</td>
                        </tr>
                    </table>
                    
                    <h2>Labour</h2>
                    <table>
                        <tr><th>Date</th><th>Worker</th><th>Description</th><th>Hours</th><th>Rate/Hour</th><th>Total</th></tr>
                        ${labour.map(l => `
                            <tr>
                                <td>${window.formatDate(l.date)}</td>
                                <td>${l.worker_name}</td>
                                <td>${l.description || 'N/A'}</td>
                                <td>${l.hours}</td>
                                <td>${window.formatCurrency(l.rate_per_hour)}</td>
                                <td>${window.formatCurrency(l.total_cost)}</td>
                            </tr>
                        `).join('')}
                        <tr class="total">
                            <td colspan="5">Total Labour Cost:</td>
                            <td>${window.formatCurrency(summary.labourTotal)}</td>
                        </tr>
                    </table>
                    
                    <h2>Payments</h2>
                    <table>
                        <tr><th>Date</th><th>Amount</th><th>Method</th><th>Description</th></tr>
                        ${payments.map(p => `
                            <tr>
                                <td>${window.formatDate(p.date)}</td>
                                <td>${window.formatCurrency(p.amount)}</td>
                                <td>${p.payment_method || 'N/A'}</td>
                                <td>${p.description || 'N/A'}</td>
                            </tr>
                        `).join('')}
                        <tr class="total">
                            <td colspan="3">Total Payments:</td>
                            <td>${window.formatCurrency(summary.paymentsTotal)}</td>
                        </tr>
                    </table>
                    
                    <div class="summary">
                        <h2>Financial Summary</h2>
                        <p><strong>Total Project Cost:</strong> ${window.formatCurrency(summary.totalCost)}</p>
                        <p><strong>Total Payments Received:</strong> ${window.formatCurrency(summary.paymentsTotal)}</p>
                        <p><strong>Balance:</strong> ${window.formatCurrency(summary.balance)}</p>
                        <p><strong>Profit/Loss:</strong> ${window.formatCurrency(summary.profit)}</p>
                    </div>
                </body>
            </html>
        `);
        reportWindow.document.close();
        reportWindow.print();
    } catch (error) {
        console.error('Error generating report:', error);
        alert('Error generating report: ' + error.message);
    }
}

async function generateInvoice() {
    if (!window.currentProjectId()) {
        alert('Please select a project first');
        return;
    }

    try {
        const summary = await window.apiCall(`/reports/project/${window.currentProjectId()}/summary`);
        const materials = await window.apiCall(`/materials/project/${window.currentProjectId()}`);
        const labour = await window.apiCall(`/labour/project/${window.currentProjectId()}`);
        
        const invoiceWindow = window.open('', '_blank');
        invoiceWindow.document.write(`
            <html>
                <head>
                    <title>Invoice - ${summary.project.name}</title>
                    <style>
                        body { font-family: Arial, sans-serif; padding: 40px; }
                        .header { text-align: center; margin-bottom: 30px; }
                        .invoice-details { display: flex; justify-content: space-between; margin: 30px 0; }
                        .invoice-number { font-size: 18px; font-weight: bold; }
                        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
                        th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
                        th { background-color: #2c3e50; color: white; }
                        .total-row { font-weight: bold; background: #f8f9fa; }
                        .footer { margin-top: 40px; text-align: center; }
                    </style>
                </head>
                <body>
                    <div class="header">
                        <h1>INVOICE</h1>
                        <p>Construction Management System</p>
                    </div>
                    
                    <div class="invoice-details">
                        <div>
                            <h3>Bill To:</h3>
                            <p><strong>${summary.project.owner_name}</strong></p>
                            <p>${summary.project.address || ''}</p>
                        </div>
                        <div>
                            <p><strong>Invoice Date:</strong> ${new Date().toLocaleDateString()}</p>
                            <p><strong>Project:</strong> ${summary.project.name}</p>
                        </div>
                    </div>
                    
                    <h2>Materials</h2>
                    <table>
                        <tr><th>Description</th><th>Quantity</th><th>Unit</th><th>Unit Price</th><th>Amount</th></tr>
                        ${materials.map(m => `
                            <tr>
                                <td>${m.name}</td>
                                <td>${m.quantity}</td>
                                <td>${m.unit}</td>
                                <td>${window.formatCurrency(m.unit_price)}</td>
                                <td>${window.formatCurrency(m.total_cost)}</td>
                            </tr>
                        `).join('')}
                        <tr class="total-row">
                            <td colspan="4">Subtotal (Materials):</td>
                            <td>${window.formatCurrency(summary.materialsTotal)}</td>
                        </tr>
                    </table>
                    
                    <h2>Labour</h2>
                    <table>
                        <tr><th>Description</th><th>Worker</th><th>Hours</th><th>Rate/Hour</th><th>Amount</th></tr>
                        ${labour.map(l => `
                            <tr>
                                <td>${l.description || 'Labour'}</td>
                                <td>${l.worker_name}</td>
                                <td>${l.hours}</td>
                                <td>${window.formatCurrency(l.rate_per_hour)}</td>
                                <td>${window.formatCurrency(l.total_cost)}</td>
                            </tr>
                        `).join('')}
                        <tr class="total-row">
                            <td colspan="4">Subtotal (Labour):</td>
                            <td>${window.formatCurrency(summary.labourTotal)}</td>
                        </tr>
                    </table>
                    
                    <table>
                        <tr class="total-row">
                            <td colspan="4"><strong>TOTAL AMOUNT:</strong></td>
                            <td><strong>${window.formatCurrency(summary.totalCost)}</strong></td>
                        </tr>
                    </table>
                    
                    <div class="footer">
                        <p>Thank you for your business!</p>
                    </div>
                </body>
            </html>
        `);
        invoiceWindow.document.close();
        invoiceWindow.print();
    } catch (error) {
        console.error('Error generating invoice:', error);
        alert('Error generating invoice: ' + error.message);
    }
}

async function exportData() {
    if (!window.currentProjectId()) {
        alert('Please select a project first');
        return;
    }

    try {
        const summary = await window.apiCall(`/reports/project/${window.currentProjectId()}/summary`);
        const materials = await window.apiCall(`/materials/project/${window.currentProjectId()}`);
        const labour = await window.apiCall(`/labour/project/${window.currentProjectId()}`);
        const payments = await window.apiCall(`/payments/project/${window.currentProjectId()}`);
        
        // Create CSV content
        let csv = 'Construction Project Data Export\n\n';
        csv += `Project: ${summary.project.name}\n`;
        csv += `Owner: ${summary.project.owner_name}\n`;
        csv += `Export Date: ${new Date().toLocaleDateString()}\n\n`;
        
        csv += 'Materials\n';
        csv += 'Date,Material Name,Quantity,Unit,Unit Price,Supplier,Total Cost\n';
        materials.forEach(m => {
            csv += `${m.date},${m.name},${m.quantity},${m.unit},${m.unit_price},${m.supplier || ''},${m.total_cost}\n`;
        });
        csv += `Total,,,${summary.materialsTotal}\n\n`;
        
        csv += 'Labour\n';
        csv += 'Date,Worker Name,Description,Hours,Rate per Hour,Total Cost\n';
        labour.forEach(l => {
            csv += `${l.date},${l.worker_name},${l.description || ''},${l.hours},${l.rate_per_hour},${l.total_cost}\n`;
        });
        csv += `Total,,,${summary.labourTotal}\n\n`;
        
        csv += 'Payments\n';
        csv += 'Date,Amount,Payment Method,Description\n';
        payments.forEach(p => {
            csv += `${p.date},${p.amount},${p.payment_method || ''},${p.description || ''}\n`;
        });
        csv += `Total,${summary.paymentsTotal}\n\n`;
        
        csv += 'Summary\n';
        csv += `Total Materials Cost,${summary.materialsTotal}\n`;
        csv += `Total Labour Cost,${summary.labourTotal}\n`;
        csv += `Total Project Cost,${summary.totalCost}\n`;
        csv += `Total Payments,${summary.paymentsTotal}\n`;
        csv += `Balance,${summary.balance}\n`;
        csv += `Profit/Loss,${summary.profit}\n`;
        
        // Download CSV
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `project_${summary.project.name}_${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        alert('Data exported successfully!');
    } catch (error) {
        console.error('Error exporting data:', error);
        alert('Error exporting data: ' + error.message);
    }
}

// Make functions available globally
window.loadReportsData = loadReportsData;

