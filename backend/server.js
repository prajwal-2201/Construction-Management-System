const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config();
const { initializeDatabase } = require('./models/database');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Serve static files from frontend directory
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// Initialize database
initializeDatabase().catch(err => {
    console.error('Failed to initialize database:', err);
    process.exit(1);
});

// Import routes
const projectsRoutes = require('./routes/projects');
const materialsRoutes = require('./routes/materials');
const labourRoutes = require('./routes/labour');
const paymentsRoutes = require('./routes/payments');
const reportsRoutes = require('./routes/reports');
const remindersRoutes = require('./routes/reminders');
const expensesRoutes = require('./routes/expenses');
const weeklyReportsRoutes = require('./routes/weekly-reports');
const workLogsRoutes = require('./routes/work-logs');

// Use routes
app.use('/api/projects', projectsRoutes);
app.use('/api/materials', materialsRoutes);
app.use('/api/labour', labourRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/reminders', remindersRoutes);
app.use('/api/expenses', expensesRoutes);
app.use('/api/weekly-reports', weeklyReportsRoutes);
app.use('/api/work-logs', workLogsRoutes);

// Root route - serve index.html
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// Start server
app.listen(PORT, () => {
    console.log(`Construction Management System running on http://localhost:${PORT}`);
});

