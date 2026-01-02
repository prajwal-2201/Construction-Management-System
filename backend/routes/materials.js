const express = require('express');
const router = express.Router();
const { getDB } = require('../models/database');

// Get all materials for a project
router.get('/project/:projectId', async (req, res) => {
    const db = getDB();
    const [err, rows] = await db.all(
        'SELECT * FROM materials WHERE project_id = ? ORDER BY date DESC',
        [req.params.projectId]
    );
    if (err) {
        res.status(500).json({ error: err.message });
        return;
    }
    res.json(rows);
});

// Get single material
router.get('/:id', async (req, res) => {
    const db = getDB();
    const [err, row] = await db.get('SELECT * FROM materials WHERE id = ?', [req.params.id]);
    if (err) {
        res.status(500).json({ error: err.message });
        return;
    }
    if (!row) {
        res.status(404).json({ error: 'Material not found' });
        return;
    }
    res.json(row);
});

// Create new material
router.post('/', async (req, res) => {
    const { project_id, name, quantity, unit, unit_price, supplier, date } = req.body;
    
    if (!project_id || !name || !quantity || !unit || !unit_price || !date) {
        res.status(400).json({ error: 'Missing required fields' });
        return;
    }

    const total_cost = parseFloat(quantity) * parseFloat(unit_price);
    const db = getDB();
    
    const result = await db.run(
        'INSERT INTO materials (project_id, name, quantity, unit, unit_price, supplier, date, total_cost) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [project_id, name, quantity, unit, unit_price, supplier || null, date, total_cost]
    );
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    res.json({
        id: result.lastID,
        project_id,
        name,
        quantity,
        unit,
        unit_price,
        supplier,
        date,
        total_cost
    });
});

// Update material
router.put('/:id', async (req, res) => {
    const { name, quantity, unit, unit_price, supplier, date } = req.body;
    const db = getDB();
    
    const total_cost = parseFloat(quantity) * parseFloat(unit_price);
    
    const result = await db.run(
        'UPDATE materials SET name = ?, quantity = ?, unit = ?, unit_price = ?, supplier = ?, date = ?, total_cost = ? WHERE id = ?',
        [name, quantity, unit, unit_price, supplier, date, total_cost, req.params.id]
    );
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    if (result.changes === 0) {
        res.status(404).json({ error: 'Material not found' });
        return;
    }
    
    res.json({ message: 'Material updated successfully' });
});

// Delete material
router.delete('/:id', async (req, res) => {
    const db = getDB();
    const result = await db.run('DELETE FROM materials WHERE id = ?', [req.params.id]);
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    if (result.changes === 0) {
        res.status(404).json({ error: 'Material not found' });
        return;
    }
    
    res.json({ message: 'Material deleted successfully' });
});

module.exports = router;
