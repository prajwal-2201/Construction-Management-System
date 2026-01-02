const express = require('express');
const router = express.Router();
const { getDB } = require('../models/database');

// Get all payments for a project
router.get('/project/:projectId', async (req, res) => {
    const db = getDB();
    const [err, rows] = await db.all(
        'SELECT * FROM payments WHERE project_id = ? ORDER BY date DESC',
        [req.params.projectId]
    );
    if (err) {
        res.status(500).json({ error: err.message });
        return;
    }
    res.json(rows);
});

// Get payments by type
router.get('/project/:projectId/type/:type', async (req, res) => {
    const db = getDB();
    const [err, rows] = await db.all(
        'SELECT * FROM payments WHERE project_id = ? AND payment_type = ? ORDER BY date DESC',
        [req.params.projectId, req.params.type]
    );
    if (err) {
        res.status(500).json({ error: err.message });
        return;
    }
    res.json(rows);
});

// Get single payment
router.get('/:id', async (req, res) => {
    const db = getDB();
    const [err, row] = await db.get('SELECT * FROM payments WHERE id = ?', [req.params.id]);
    if (err) {
        res.status(500).json({ error: err.message });
        return;
    }
    if (!row) {
        res.status(404).json({ error: 'Payment not found' });
        return;
    }
    res.json(row);
});

// Create new payment
router.post('/', async (req, res) => {
    const { project_id, amount, date, payment_method, payment_type, description } = req.body;
    
    if (!project_id || !amount || !date) {
        res.status(400).json({ error: 'Missing required fields' });
        return;
    }

    // Validate payment type
    const validTypes = ['from_owner', 'to_labour'];
    const finalPaymentType = payment_type || 'from_owner';
    
    if (!validTypes.includes(finalPaymentType)) {
        res.status(400).json({ error: 'Invalid payment type. Must be "from_owner" or "to_labour"' });
        return;
    }

    const db = getDB();
    
    const result = await db.run(
        'INSERT INTO payments (project_id, amount, date, payment_method, payment_type, description) VALUES (?, ?, ?, ?, ?, ?)',
        [project_id, amount, date, payment_method || null, finalPaymentType, description || null]
    );
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    res.json({
        id: result.lastID,
        project_id,
        amount,
        date,
        payment_method,
        payment_type: finalPaymentType,
        description
    });
});

// Update payment
router.put('/:id', async (req, res) => {
    const { amount, date, payment_method, payment_type, description } = req.body;
    const db = getDB();
    
    const validTypes = ['from_owner', 'to_labour'];
    const finalPaymentType = payment_type || 'from_owner';
    
    if (!validTypes.includes(finalPaymentType)) {
        res.status(400).json({ error: 'Invalid payment type. Must be "from_owner" or "to_labour"' });
        return;
    }
    
    const result = await db.run(
        'UPDATE payments SET amount = ?, date = ?, payment_method = ?, payment_type = ?, description = ? WHERE id = ?',
        [amount, date, payment_method, finalPaymentType, description, req.params.id]
    );
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    if (result.changes === 0) {
        res.status(404).json({ error: 'Payment not found' });
        return;
    }
    
    res.json({ message: 'Payment updated successfully' });
});

// Delete payment
router.delete('/:id', async (req, res) => {
    const db = getDB();
    const result = await db.run('DELETE FROM payments WHERE id = ?', [req.params.id]);
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    if (result.changes === 0) {
        res.status(404).json({ error: 'Payment not found' });
        return;
    }
    
    res.json({ message: 'Payment deleted successfully' });
});

module.exports = router;
