const express = require('express');
const router = express.Router();
const { getDB } = require('../models/database');

// Get project summary with totals
router.get('/project/:projectId/summary', async (req, res) => {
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

        // Get materials total
        const [materialsErr, materialsResult] = await db.get(
            'SELECT COALESCE(SUM(total_cost), 0) as total FROM materials WHERE project_id = ?',
            [projectId]
        );
        if (materialsErr) {
            res.status(500).json({ error: materialsErr.message });
            return;
        }

        // Get labour total
        const [labourErr, labourResult] = await db.get(
            'SELECT COALESCE(SUM(total_cost), 0) as total FROM labour WHERE project_id = ?',
            [projectId]
        );
        if (labourErr) {
            res.status(500).json({ error: labourErr.message });
            return;
        }

        // Get payments from owner
        const [fromOwnerErr, fromOwnerResult] = await db.get(
            "SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE project_id = ? AND (payment_type = 'from_owner' OR payment_type IS NULL)",
            [projectId]
        );
        if (fromOwnerErr) {
            res.status(500).json({ error: fromOwnerErr.message });
            return;
        }

        // Get payments to labour
        const [toLabourErr, toLabourResult] = await db.get(
            "SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE project_id = ? AND payment_type = 'to_labour'",
            [projectId]
        );
        if (toLabourErr) {
            res.status(500).json({ error: toLabourErr.message });
            return;
        }

        // Get expenses (food + transport)
        const [foodErr, foodResult] = await db.get(
            "SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE project_id = ? AND expense_type = 'food'",
            [projectId]
        );
        const [transportErr, transportResult] = await db.get(
            "SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE project_id = ? AND expense_type = 'transport'",
            [projectId]
        );

        const materialsTotal = parseFloat(materialsResult.total) || 0;
        const labourTotal = parseFloat(labourResult.total) || 0;
        const paymentsFromOwner = parseFloat(fromOwnerResult.total) || 0;
        const paymentsToLabour = parseFloat(toLabourResult.total) || 0;
        const foodTotal = parseFloat(foodResult?.total) || 0;
        const transportTotal = parseFloat(transportResult?.total) || 0;
        const expensesTotal = foodTotal + transportTotal;
        const totalCost = materialsTotal + labourTotal + paymentsToLabour + expensesTotal;
        const netPayments = paymentsFromOwner - paymentsToLabour;
        const profit = paymentsFromOwner - totalCost;
        const balance = totalCost - paymentsFromOwner;

        res.json({
            project,
            materialsTotal,
            labourTotal,
            foodTotal,
            transportTotal,
            expensesTotal,
            totalCost,
            paymentsFromOwner,
            paymentsToLabour,
            netPayments,
            profit,
            balance
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get all projects summary
router.get('/all-projects', async (req, res) => {
    const db = getDB();
    
    try {
        const [err, projects] = await db.all('SELECT * FROM projects ORDER BY created_at DESC');
        if (err) {
            res.status(500).json({ error: err.message });
            return;
        }

        const summaries = [];

        for (const project of projects) {
            const projectId = project.id;

            // Get totals for this project
            const [materialsErr, materialsResult] = await db.get(
                'SELECT COALESCE(SUM(total_cost), 0) as total FROM materials WHERE project_id = ?',
                [projectId]
            );
            
            const [labourErr, labourResult] = await db.get(
                'SELECT COALESCE(SUM(total_cost), 0) as total FROM labour WHERE project_id = ?',
                [projectId]
            );
            
            const [fromOwnerErr, fromOwnerResult] = await db.get(
                "SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE project_id = ? AND (payment_type = 'from_owner' OR payment_type IS NULL)",
                [projectId]
            );
            
            const [toLabourErr, toLabourResult] = await db.get(
                "SELECT COALESCE(SUM(amount), 0) as total FROM payments WHERE project_id = ? AND payment_type = 'to_labour'",
                [projectId]
            );

            const [foodErr, foodResult] = await db.get(
                "SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE project_id = ? AND expense_type = 'food'",
                [projectId]
            );
            const [transportErr, transportResult] = await db.get(
                "SELECT COALESCE(SUM(amount), 0) as total FROM expenses WHERE project_id = ? AND expense_type = 'transport'",
                [projectId]
            );

            const materialsTotal = parseFloat(materialsResult?.total) || 0;
            const labourTotal = parseFloat(labourResult?.total) || 0;
            const paymentsFromOwner = parseFloat(fromOwnerResult?.total) || 0;
            const paymentsToLabour = parseFloat(toLabourResult?.total) || 0;
            const foodTotal = parseFloat(foodResult?.total) || 0;
            const transportTotal = parseFloat(transportResult?.total) || 0;
            const expensesTotal = foodTotal + transportTotal;
            const totalCost = materialsTotal + labourTotal + paymentsToLabour + expensesTotal;
            const profit = paymentsFromOwner - totalCost;

            summaries.push({
                ...project,
                materialsTotal,
                labourTotal,
                foodTotal,
                transportTotal,
                expensesTotal,
                totalCost,
                paymentsFromOwner,
                paymentsToLabour,
                profit
            });
        }

        res.json({ projects: summaries });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

module.exports = router;
