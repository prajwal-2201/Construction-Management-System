// Weekly Reports management
document.addEventListener('DOMContentLoaded', () => {
    setupWeeklyReportHandlers();
});

function setupWeeklyReportHandlers() {
    // Set default week dates (current week)
    const today = new Date();
    const startOfWeek = new Date(today);
    startOfWeek.setDate(today.getDate() - today.getDay()); // Sunday
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6); // Saturday

    document.getElementById('weekStartDate').valueAsDate = startOfWeek;
    document.getElementById('weekEndDate').valueAsDate = endOfWeek;

    // Generate report button
    document.getElementById('generateWeeklyReportBtn').addEventListener('click', () => {
        generateWeeklyReport();
    });
}

function loadWeeklyReportsData() {
    // Auto-generate report for current week
    generateWeeklyReport();
}

async function generateWeeklyReport() {
    if (!window.currentProjectId()) {
        document.getElementById('weeklyReportContent').innerHTML = '<div class="empty-state"><p>Please select a project first</p></div>';
        return;
    }

    const startDate = document.getElementById('weekStartDate').value;
    const endDate = document.getElementById('weekEndDate').value;

    if (!startDate || !endDate) {
        alert('Please select both start and end dates');
        return;
    }

    try {
        const report = await window.apiCall(`/weekly-reports/project/${window.currentProjectId()}?startDate=${startDate}&endDate=${endDate}`);
        displayWeeklyReport(report);
    } catch (error) {
        console.error('Error generating weekly report:', error);
        alert('Error generating report: ' + error.message);
    }
}

function displayWeeklyReport(report) {
    const container = document.getElementById('weeklyReportContent');
    const { week, income, expenses, labourDetails, expensesDetails, workLogs, profit, profitLoss } = report;

    const profitClass = profit >= 0 ? 'text-success' : 'text-danger';
    const profitLabel = profitLoss === 'profit' ? 'Profit' : 'Loss';

    let html = `
        <div class="weekly-report">
            <h2>Weekly Report: ${window.formatDate(week.startDate)} to ${window.formatDate(week.endDate)}</h2>
            
            <div class="report-section">
                <h3 style="color: #27ae60; margin-bottom: 15px;">💰 Income</h3>
                <div class="stat-box" style="background: #e8f5e9; padding: 15px; border-radius: 5px; margin-bottom: 20px;">
                    <p style="font-size: 18px; margin: 0;"><strong>From Owner:</strong> <span style="color: #27ae60; font-size: 24px;">${window.formatCurrency(income.fromOwner)}</span></p>
                </div>
            </div>

            <div class="report-section">
                <h3 style="color: #e74c3c; margin-bottom: 15px;">💸 Expenses</h3>
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 15px; margin-bottom: 20px;">
                    <div class="stat-box" style="background: #fff3e0; padding: 15px; border-radius: 5px;">
                        <p style="margin: 0;"><strong>Materials:</strong></p>
                        <p style="font-size: 20px; margin: 5px 0 0 0; color: #e67e22;">${window.formatCurrency(expenses.materials)}</p>
                    </div>
                    <div class="stat-box" style="background: #e3f2fd; padding: 15px; border-radius: 5px;">
                        <p style="margin: 0;"><strong>Labour:</strong></p>
                        <p style="font-size: 20px; margin: 5px 0 0 0; color: #2196f3;">${window.formatCurrency(expenses.labour)}</p>
                    </div>
                    <div class="stat-box" style="background: #f3e5f5; padding: 15px; border-radius: 5px;">
                        <p style="margin: 0;"><strong>Food:</strong></p>
                        <p style="font-size: 20px; margin: 5px 0 0 0; color: #9c27b0;">${window.formatCurrency(expenses.food)}</p>
                    </div>
                    <div class="stat-box" style="background: #e0f2f1; padding: 15px; border-radius: 5px;">
                        <p style="margin: 0;"><strong>Transport:</strong></p>
                        <p style="font-size: 20px; margin: 5px 0 0 0; color: #00897b;">${window.formatCurrency(expenses.transport)}</p>
                    </div>
                </div>
                <div style="background: #ffebee; padding: 15px; border-radius: 5px; margin-bottom: 20px;">
                    <p style="font-size: 18px; margin: 0;"><strong>Total Expenses:</strong> <span style="color: #e74c3c; font-size: 24px;">${window.formatCurrency(expenses.total)}</span></p>
                </div>
            </div>

            <div class="report-section">
                <h3 style="margin-bottom: 15px;">👷 Labour Details</h3>
                <table class="data-table">
                    <thead>
                        <tr>
                            <th>Worker Name</th>
                            <th>Type</th>
                            <th>Days Worked</th>
                            <th>Work Description</th>
                            <th>Total Cost</th>
                        </tr>
                    </thead>
                    <tbody>
    `;

    if (labourDetails.length === 0) {
        html += '<tr><td colspan="5" style="text-align: center; padding: 20px;">No labour entries for this week</td></tr>';
    } else {
        labourDetails.forEach(labour => {
            const typeLabel = labour.labour_type === 'mason' ? 'Mason' : 'Helper';
            const typeBadge = labour.labour_type === 'mason' ? 'badge-active' : 'badge-on-hold';
            const descriptions = labour.descriptions && labour.descriptions.length > 0 
                ? labour.descriptions.join(', ') 
                : 'N/A';
            
            html += `
                <tr>
                    <td><strong>${labour.worker_name}</strong></td>
                    <td><span class="badge ${typeBadge}">${typeLabel}</span></td>
                    <td>${labour.total_days}</td>
                    <td>${descriptions}</td>
                    <td><strong>${window.formatCurrency(labour.total_cost)}</strong></td>
                </tr>
            `;
        });
    }

    html += `
                    </tbody>
                </table>
            </div>

            <div class="report-section">
                <h3 style="margin-bottom: 15px;">🍽️ Food & Transport Expenses</h3>
    `;

    if (expensesDetails.length === 0) {
        html += '<p style="text-align: center; padding: 20px;">No expenses recorded for this week</p>';
    } else {
        html += `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Type</th>
                        <th>Amount</th>
                        <th>Description</th>
                    </tr>
                </thead>
                <tbody>
        `;

        expensesDetails.forEach(expense => {
            const typeLabel = expense.expense_type === 'food' ? 'Food' : 'Transport';
            const typeBadge = expense.expense_type === 'food' ? 'badge-active' : 'badge-on-hold';
            
            html += `
                <tr>
                    <td>${window.formatDate(expense.date)}</td>
                    <td><span class="badge ${typeBadge}">${typeLabel}</span></td>
                    <td>${window.formatCurrency(expense.amount)}</td>
                    <td>${expense.description || 'N/A'}</td>
                </tr>
            `;
        });

        html += `
                </tbody>
            </table>
        `;
    }

    html += `
            </div>

            <div class="report-section">
                <h3 style="margin-bottom: 15px;">📝 Work Logs (Daily / Weekly)</h3>
    `;

    if (!workLogs || workLogs.length === 0) {
        html += '<p style="text-align: center; padding: 20px;">No work logs recorded for this week</p>';
    } else {
        html += `
            <table class="data-table">
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Type</th>
                        <th>Note</th>
                    </tr>
                </thead>
                <tbody>
        `;
        workLogs.forEach(log => {
            const typeLabel = log.period === 'weekly' ? 'Weekly' : 'Daily';
            const typeBadge = log.period === 'weekly' ? 'badge-on-hold' : 'badge-active';
            html += `
                <tr>
                    <td>${window.formatDate(log.date)}</td>
                    <td><span class="badge ${typeBadge}">${typeLabel}</span></td>
                    <td>${log.note}</td>
                </tr>
            `;
        });
        html += `
                </tbody>
            </table>
        `;
    }

    html += `
            </div>

            <div class="report-section" style="margin-top: 30px;">
                <div style="background: ${profit >= 0 ? '#e8f5e9' : '#ffebee'}; padding: 20px; border-radius: 8px; text-align: center;">
                    <h2 style="margin: 0 0 10px 0; color: ${profit >= 0 ? '#27ae60' : '#e74c3c'};">${profitLabel.toUpperCase()}</h2>
                    <p style="font-size: 36px; font-weight: bold; margin: 0; color: ${profit >= 0 ? '#27ae60' : '#e74c3c'};">
                        ${window.formatCurrency(Math.abs(profit))}
                    </p>
                    <p style="margin: 10px 0 0 0; color: #666;">
                        Income: ${window.formatCurrency(income.fromOwner)} - Expenses: ${window.formatCurrency(expenses.total)}
                    </p>
                </div>
            </div>
        </div>
    `;

    container.innerHTML = html;
}

// Make functions available globally
window.loadWeeklyReportsData = loadWeeklyReportsData;
window.generateWeeklyReport = generateWeeklyReport;

