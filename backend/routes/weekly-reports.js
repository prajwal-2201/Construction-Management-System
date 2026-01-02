const express = require('express');
const router = express.Router();
const { getDB } = require('../models/database');

// Get weekly report for a project
router.get('/project/:projectId', async (req, res) => {
    const { startDate, endDate } = req.query;
    
    if (!startDate || !endDate) {
        res.status(400).json({ error: 'startDate and endDate query parameters are required' });
        return;
    }

    const db = getDB();
    const projectId = req.params.projectId;

    try {
        // Get project details
        const [projectErr, project] = await db.get('SELECT * FROM projects WHERE id = ?', [projectId]);
        if (projectErr) {
            res.status(500).json({ error: projectErr.message });
            return;
        }
        if (!project) {
            res.status(404).json({ error: 'Project not found' });
            return;
        }

        // Get payments from owner in this week
        const [fromOwnerErr, fromOwnerResult] = await db.get(
            "SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE project_id = ? AND (payment_type = 'from_owner' OR payment_type IS NULL) AND date >= ? AND date <= ?",
            [projectId, startDate, endDate]
        );

        // Get labour entries grouped by worker
        const [labourErr, labourEntries] = await db.all(
            'SELECT worker_name, labour_type, SUM(days) as total_days, GROUP_CONCAT(DISTINCT description SEPARATOR "; ") as descriptions, SUM(total_cost) as total_cost FROM labour WHERE project_id = ? AND date >= ? AND date <= ? GROUP BY worker_name, labour_type ORDER BY worker_name',
            [projectId, startDate, endDate]
        );

        // Get materials cost
        const [materialsErr, materialsResult] = await db.get(
            'SELECT COALESCE(SUM(total_cost), 0) as total FROM materials WHERE project_id = ? AND date >= ? AND date <= ?',
            [projectId, startDate, endDate]
        );

        // Get expenses (food + transport)
        const [foodErr, foodResult] = await db.get(
            "SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE project_id = ? AND expense_type = 'food' AND date >= ? AND date <= ?",
            [projectId, startDate, endDate]
        );

        const [transportErr, transportResult] = await db.get(
            "SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE project_id = ? AND expense_type = 'transport' AND date >= ? AND date <= ?",
            [projectId, startDate, endDate]
        );

        // Get all expenses details
        const [expensesErr, expenses] = await db.all(
            'SELECT * FROM expenses WHERE project_id = ? AND date >= ? AND date <= ? ORDER BY date DESC',
            [projectId, startDate, endDate]
        );

        const paymentsFromOwner = parseFloat(fromOwnerResult.total) || 0;
        const materialsTotal = parseFloat(materialsResult.total) || 0;
        const foodTotal = parseFloat(foodResult.total) || 0;
        const transportTotal = parseFloat(transportResult.total) || 0;
        
        // Calculate labour total from grouped data
        const labourTotal = labourEntries.reduce((sum, entry) => sum + parseFloat(entry.total_cost || 0), 0);
        
        const totalExpenses = materialsTotal + labourTotal + foodTotal + transportTotal;
        const profit = paymentsFromOwner - totalExpenses;

        // Work logs (daily + weekly) in the range
        const [logsErr, logs] = await db.all(
            'SELECT * FROM work_logs WHERE project_id = ? AND date >= ? AND date <= ? ORDER BY date DESC, created_at DESC',
            [projectId, startDate, endDate]
        );
        if (logsErr) {
            res.status(500).json({ error: logsErr.message });
            return;
        }

        res.json({
            project,
            week: {
                startDate,
                endDate
            },
            income: {
                fromOwner: paymentsFromOwner
            },
            expenses: {
                materials: materialsTotal,
                labour: labourTotal,
                food: foodTotal,
                transport: transportTotal,
                total: totalExpenses
            },
            labourDetails: labourEntries.map(entry => ({
                worker_name: entry.worker_name,
                labour_type: entry.labour_type,
                total_days: parseFloat(entry.total_days),
                descriptions: entry.descriptions ? entry.descriptions.split('; ') : [],
                total_cost: parseFloat(entry.total_cost)
            })),
            expensesDetails: expenses || [],
            workLogs: logs || [],
            profit,
            profitLoss: profit >= 0 ? 'profit' : 'loss'
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;

