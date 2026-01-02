const express = require('express');
const router = express.Router();
const { getDB } = require('../models/database');

// Get all expenses for a project
router.get('/project/:projectId', async (req, res) => {
    const db = getDB();
    const [err, rows] = await db.all(
        'SELECT * FROM expenses WHERE project_id = ? ORDER BY date DESC',
        [req.params.projectId]
    );
    if (err) {
        res.status(500).json({ error: err.message });
        return;
    }
    res.json(rows);
});

// Get expenses by type
router.get('/project/:projectId/type/:type', async (req, res) => {
    const db = getDB();
    const [err, rows] = await db.all(
        'SELECT * FROM expenses WHERE project_id = ? AND expense_type = ? ORDER BY date DESC',
        [req.params.projectId, req.params.type]
    );
    if (err) {
        res.status(500).json({ error: err.message });
        return;
    }
    res.json(rows);
});

// Get single expense
router.get('/:id', async (req, res) => {
    const db = getDB();
    const [err, row] = await db.get('SELECT * FROM expenses WHERE id = ?', [req.params.id]);
    if (err) {
        res.status(500).json({ error: err.message });
        return;
    }
    if (!row) {
        res.status(404).json({ error: 'Expense not found' });
        return;
    }
    res.json(row);
});

// Create new expense
router.post('/', async (req, res) => {
    const { project_id, expense_type, amount, date, description } = req.body;
    
    if (!project_id || !expense_type || !amount || !date) {
        res.status(400).json({ error: 'Missing required fields' });
        return;
    }

    // Validate expense type
    const validTypes = ['food', 'transport'];
    if (!validTypes.includes(expense_type)) {
        res.status(400).json({ error: 'Invalid expense type. Must be "food" or "transport"' });
        return;
    }

    const db = getDB();
    
    const result = await db.run(
        'INSERT INTO expenses (project_id, expense_type, amount, date, description) VALUES (?, ?, ?, ?, ?)',
        [project_id, expense_type, amount, date, description || null]
    );
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    res.json({
        id: result.lastID,
        project_id,
        expense_type,
        amount,
        date,
        description
    });
});

// Update expense
router.put('/:id', async (req, res) => {
    const { expense_type, amount, date, description } = req.body;
    const db = getDB();
    
    const validTypes = ['food', 'transport'];
    if (expense_type && !validTypes.includes(expense_type)) {
        res.status(400).json({ error: 'Invalid expense type. Must be "food" or "transport"' });
        return;
    }
    
    const result = await db.run(
        'UPDATE expenses SET expense_type = ?, amount = ?, date = ?, description = ? WHERE id = ?',
        [expense_type, amount, date, description, req.params.id]
    );
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    if (result.changes === 0) {
        res.status(404).json({ error: 'Expense not found' });
        return;
    }
    
    res.json({ message: 'Expense updated successfully' });
});

// Delete expense
router.delete('/:id', async (req, res) => {
    const db = getDB();
    const result = await db.run('DELETE FROM expenses WHERE id = ?', [req.params.id]);
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    if (result.changes === 0) {
        res.status(404).json({ error: 'Expense not found' });
        return;
    }
    
    res.json({ message: 'Expense deleted successfully' });
});

module.exports = router;





