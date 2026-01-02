const express = require('express');
const router = express.Router();
const { getDB } = require('../models/database');

// Get all labour entries for a project
router.get('/project/:projectId', async (req, res) => {
    const db = getDB();
    const [err, rows] = await db.all(
        'SELECT * FROM labour WHERE project_id = ? ORDER BY date DESC',
        [req.params.projectId]
    );
    if (err) {
        res.status(500).json({ error: err.message });
        return;
    }
    res.json(rows);
});

// Get single labour entry
router.get('/:id', async (req, res) => {
    const db = getDB();
    const [err, row] = await db.get('SELECT * FROM labour WHERE id = ?', [req.params.id]);
    if (err) {
        res.status(500).json({ error: err.message });
        return;
    }
    if (!row) {
        res.status(404).json({ error: 'Labour entry not found' });
        return;
    }
    res.json(row);
});

// Create new labour entry
router.post('/', async (req, res) => {
    const { project_id, worker_name, labour_type, description, days, rate_per_day, date } = req.body;
    
    if (!project_id || !worker_name || !labour_type || days === undefined || !rate_per_day || !date) {
        res.status(400).json({ error: 'Missing required fields' });
        return;
    }

    // Validate labour type
    if (!['mason', 'helper'].includes(labour_type)) {
        res.status(400).json({ error: 'Invalid labour type. Must be "mason" or "helper"' });
        return;
    }

    const total_cost = parseFloat(days) * parseFloat(rate_per_day);
    const db = getDB();
    
    const result = await db.run(
        'INSERT INTO labour (project_id, worker_name, labour_type, description, days, rate_per_day, date, total_cost) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [project_id, worker_name, labour_type, description || null, days, rate_per_day, date, total_cost]
    );
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    res.json({
        id: result.lastID,
        project_id,
        worker_name,
        labour_type,
        description,
        days,
        rate_per_day,
        date,
        total_cost
    });
});

// Update labour entry
router.put('/:id', async (req, res) => {
    const { worker_name, labour_type, description, days, rate_per_day, date } = req.body;
    const db = getDB();
    
    if (labour_type && !['mason', 'helper'].includes(labour_type)) {
        res.status(400).json({ error: 'Invalid labour type. Must be "mason" or "helper"' });
        return;
    }
    
    const total_cost = parseFloat(days) * parseFloat(rate_per_day);
    
    const result = await db.run(
        'UPDATE labour SET worker_name = ?, labour_type = ?, description = ?, days = ?, rate_per_day = ?, date = ?, total_cost = ? WHERE id = ?',
        [worker_name, labour_type, description, days, rate_per_day, date, total_cost, req.params.id]
    );
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    if (result.changes === 0) {
        res.status(404).json({ error: 'Labour entry not found' });
        return;
    }
    
    res.json({ message: 'Labour entry updated successfully' });
});

// Delete labour entry
router.delete('/:id', async (req, res) => {
    const db = getDB();
    const result = await db.run('DELETE FROM labour WHERE id = ?', [req.params.id]);
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    if (result.changes === 0) {
        res.status(404).json({ error: 'Labour entry not found' });
        return;
    }
    
    res.json({ message: 'Labour entry deleted successfully' });
});

module.exports = router;
