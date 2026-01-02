const express = require('express');
const router = express.Router();
const { getDB } = require('../models/database');

// Get all projects
router.get('/', async (req, res) => {
    const db = getDB();
    const [err, rows] = await db.all('SELECT * FROM projects ORDER BY created_at DESC');
    if (err) {
        res.status(500).json({ error: err.message });
        return;
    }
    res.json(rows);
});

// Get single project
router.get('/:id', async (req, res) => {
    const db = getDB();
    const [err, row] = await db.get('SELECT * FROM projects WHERE id = ?', [req.params.id]);
    if (err) {
        res.status(500).json({ error: err.message });
        return;
    }
    if (!row) {
        res.status(404).json({ error: 'Project not found' });
        return;
    }
    res.json(row);
});

// Helper to compute estimates based on square feet and floors
function computeEstimates(square_feet, floors) {
    const sqft = parseFloat(square_feet || 0);
    if (!sqft || sqft <= 0) return { estMin: null, estMax: null, estMid: null };
    const chandaras = sqft / 100; // 1 chandara = 100 sqft
    const floorsMap = { 'G': 1, 'G+1': 2, 'G+2': 3 };
    const multiplier = floorsMap[floors] || 1;
    const estMin = chandaras * 30000 * multiplier;
    const estMax = chandaras * 34000 * multiplier;
    const estMid = (estMin + estMax) / 2;
    return { estMin, estMax, estMid };
}

// Create new project
router.post('/', async (req, res) => {
    const { name, address, owner_name, start_date, status, square_feet, floors, agreed_amount } = req.body;
    
    if (!name || !owner_name) {
        res.status(400).json({ error: 'Name and owner name are required' });
        return;
    }

    const { estMin, estMax, estMid } = computeEstimates(square_feet, floors);

    const db = getDB();
    const result = await db.run(
        `INSERT INTO projects (name, address, owner_name, start_date, status, square_feet, floors, 
            estimated_cost_min, estimated_cost_max, estimated_cost, agreed_amount)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            name,
            address || null,
            owner_name,
            start_date || null,
            status || 'active',
            square_feet || null,
            floors || 'G',
            estMin,
            estMax,
            estMid,
            agreed_amount || null
        ]
    );
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    res.json({ 
        id: result.lastID, 
        name, 
        address, 
        owner_name, 
        start_date, 
        status, 
        square_feet, 
        floors, 
        estimated_cost_min: estMin, 
        estimated_cost_max: estMax, 
        estimated_cost: estMid,
        agreed_amount
    });
});

// Update project
router.put('/:id', async (req, res) => {
    const { name, address, owner_name, start_date, status, square_feet, floors, agreed_amount } = req.body;
    const db = getDB();

    const { estMin, estMax, estMid } = computeEstimates(square_feet, floors);
    
    const result = await db.run(
        `UPDATE projects 
         SET name = ?, address = ?, owner_name = ?, start_date = ?, status = ?, 
             square_feet = ?, floors = ?, estimated_cost_min = ?, estimated_cost_max = ?, estimated_cost = ?, agreed_amount = ?
         WHERE id = ?`,
        [
            name,
            address,
            owner_name,
            start_date,
            status,
            square_feet,
            floors,
            estMin,
            estMax,
            estMid,
            agreed_amount,
            req.params.id
        ]
    );
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    if (result.changes === 0) {
        res.status(404).json({ error: 'Project not found' });
        return;
    }
    
    res.json({ message: 'Project updated successfully' });
});

// Delete project
router.delete('/:id', async (req, res) => {
    const db = getDB();
    const result = await db.run('DELETE FROM projects WHERE id = ?', [req.params.id]);
    
    if (result.error) {
        res.status(500).json({ error: result.error.message });
        return;
    }
    
    if (result.changes === 0) {
        res.status(404).json({ error: 'Project not found' });
        return;
    }
    
    res.json({ message: 'Project deleted successfully' });
});

module.exports = router;
