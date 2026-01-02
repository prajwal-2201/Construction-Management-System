const express = require('express');
const router = express.Router();
const { getDB } = require('../models/database');

// Get work logs for a project (optional period and date range)
router.get('/project/:projectId', async (req, res) => {
    const db = getDB();
    const { period, startDate, endDate } = req.query;
    const params = [req.params.projectId];
    let query = 'SELECT * FROM work_logs WHERE project_id = ?';

    if (period) {
        query += ' AND period = ?';
        params.push(period);
    }
    if (startDate) {
        query += ' AND date >= ?';
        params.push(startDate);
    }
    if (endDate) {
        query += ' AND date <= ?';
        params.push(endDate);
    }
    query += ' ORDER BY date DESC, created_at DESC';

    const [err, rows] = await db.all(query, params);
    if (err) {
        res.status(500).json({ error: err.message });
        return;
    }
    res.json(rows);
});

// Get single log
router.get('/:id', async (req, res) => {
    const db = getDB();
    const [err, row] = await db.get('SELECT * FROM work_logs WHERE id = ?', [req.params.id]);
    if (err) {
        res.status(500).json({ error: err.message });
        return;
    }
    if (!row) {
        res.status(404).json({ error: 'Log not found' });
        return;
    }
    res.json(row);
});

// Create log
router.post('/', async (req, res) => {
    const { project_id, period, date, note } = req.body;

    if (!project_id || !period || !date || !note) {
        res.status(400).json({ error: 'project_id, period, date, and note are required' });
        return;
    }
    if (!['daily', 'weekly'].includes(period)) {
        res.status(400).json({ error: 'period must be daily or weekly' });
        return;
    }

    const db = getDB();
    const result = await db.run(
        'INSERT INTO work_logs (project_id, period, date, note) VALUES (?, ?, ?, ?)',
        [project_id, period, date, note]
    );

    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }

    res.json({ id: result.lastID, project_id, period, date, note });
});

// Update log
router.put('/:id', async (req, res) => {
    const { period, date, note } = req.body;
    if (period && !['daily', 'weekly'].includes(period)) {
        res.status(400).json({ error: 'period must be daily or weekly' });
        return;
    }

    const db = getDB();
    const result = await db.run(
        'UPDATE work_logs SET period = ?, date = ?, note = ? WHERE id = ?',
        [period, date, note, req.params.id]
    );

    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    if (result.changes === 0) {
        res.status(404).json({ error: 'Log not found' });
        return;
    }
    res.json({ message: 'Log updated successfully' });
});

// Delete log
router.delete('/:id', async (req, res) => {
    const db = getDB();
    const result = await db.run('DELETE FROM work_logs WHERE id = ?', [req.params.id]);
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    if (result.changes === 0) {
        res.status(404).json({ error: 'Log not found' });
        return;
    }
    res.json({ message: 'Log deleted successfully' });
});

module.exports = router;





