const express = require('express');
const router = express.Router();
const { getDB } = require('../models/database');

// Get all reminders for a project
router.get('/project/:projectId', async (req, res) => {
    const db = getDB();
    const [err, rows] = await db.all(
        'SELECT * FROM reminders WHERE project_id = ? ORDER BY due_date ASC',
        [req.params.projectId]
    );
    if (err) {
        res.status(500).json({ error: err.message });
        return;
    }
    res.json(rows);
});

// Get single reminder
router.get('/:id', async (req, res) => {
    const db = getDB();
    const [err, row] = await db.get('SELECT * FROM reminders WHERE id = ?', [req.params.id]);
    if (err) {
        res.status(500).json({ error: err.message });
        return;
    }
    if (!row) {
        res.status(404).json({ error: 'Reminder not found' });
        return;
    }
    res.json(row);
});

// Create new reminder
router.post('/', async (req, res) => {
    const { project_id, type, title, description, due_date } = req.body;
    
    if (!project_id || !type || !title || !due_date) {
        res.status(400).json({ error: 'Missing required fields' });
        return;
    }

    const db = getDB();
    
    const result = await db.run(
        'INSERT INTO reminders (project_id, type, title, description, due_date) VALUES (?, ?, ?, ?, ?)',
        [project_id, type, title, description || null, due_date]
    );
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    res.json({
        id: result.lastID,
        project_id,
        type,
        title,
        description,
        due_date
    });
});

// Update reminder
router.put('/:id', async (req, res) => {
    const { type, title, description, due_date, completed } = req.body;
    const db = getDB();
    
    const result = await db.run(
        'UPDATE reminders SET type = ?, title = ?, description = ?, due_date = ?, completed = ? WHERE id = ?',
        [type, title, description, due_date, completed || 0, req.params.id]
    );
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    if (result.changes === 0) {
        res.status(404).json({ error: 'Reminder not found' });
        return;
    }
    
    res.json({ message: 'Reminder updated successfully' });
});

// Delete reminder
router.delete('/:id', async (req, res) => {
    const db = getDB();
    const result = await db.run('DELETE FROM reminders WHERE id = ?', [req.params.id]);
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    if (result.changes === 0) {
        res.status(404).json({ error: 'Reminder not found' });
        return;
    }
    
    res.json({ message: 'Reminder deleted successfully' });
});

module.exports = router;
