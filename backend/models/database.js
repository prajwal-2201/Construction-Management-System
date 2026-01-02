const mysql = require('mysql2/promise');
require('dotenv').config();

// MySQL connection configuration
const dbConfig = {
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'construction_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    decimalNumbers: true  // Return DECIMAL as numbers instead of strings
};

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Test connection
pool.getConnection()
    .then(connection => {
        console.log('Connected to MySQL database');
        connection.release();
    })
    .catch(err => {
        console.error('Error connecting to MySQL:', err.message);
        console.log('Please make sure MySQL is running and the database exists.');
    });

// Initialize database schema
async function initializeDatabase() {
    try {
        // Create database if it doesn't exist
        const tempPool = mysql.createPool({
            host: dbConfig.host,
            user: dbConfig.user,
            password: dbConfig.password,
            waitForConnections: true,
            connectionLimit: 10
        });

        await tempPool.query(`CREATE DATABASE IF NOT EXISTS ${dbConfig.database}`);
        await tempPool.end();

        // Create tables
        await pool.query(`
            CREATE TABLE IF NOT EXISTS projects (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                address TEXT,
                owner_name VARCHAR(255) NOT NULL,
                start_date DATE,
                status VARCHAR(50) DEFAULT 'active',
                square_feet DECIMAL(10, 2),
                floors ENUM('G', 'G+1', 'G+2') DEFAULT 'G',
                estimated_cost_min DECIMAL(12, 2),
                estimated_cost_max DECIMAL(12, 2),
                estimated_cost DECIMAL(12, 2),
                agreed_amount DECIMAL(12, 2),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        // Project migrations for new estimation fields
        const projectMigrations = [
            { name: 'square_feet', ddl: "ALTER TABLE projects ADD COLUMN square_feet DECIMAL(10, 2) AFTER status" },
            { name: 'floors', ddl: "ALTER TABLE projects ADD COLUMN floors ENUM('G','G+1','G+2') DEFAULT 'G' AFTER square_feet" },
            { name: 'estimated_cost_min', ddl: "ALTER TABLE projects ADD COLUMN estimated_cost_min DECIMAL(12, 2) AFTER floors" },
            { name: 'estimated_cost_max', ddl: "ALTER TABLE projects ADD COLUMN estimated_cost_max DECIMAL(12, 2) AFTER estimated_cost_min" },
            { name: 'estimated_cost', ddl: "ALTER TABLE projects ADD COLUMN estimated_cost DECIMAL(12, 2) AFTER estimated_cost_max" },
            { name: 'agreed_amount', ddl: "ALTER TABLE projects ADD COLUMN agreed_amount DECIMAL(12, 2) AFTER estimated_cost" },
        ];

        for (const mig of projectMigrations) {
            try {
                const [cols] = await pool.query(`SHOW COLUMNS FROM projects LIKE '${mig.name}'`);
                if (cols.length === 0) {
                    await pool.query(mig.ddl);
                }
            } catch (error) {
                console.log(`Project migration (${mig.name}):`, error.message);
            }
        }

        await pool.query(`
            CREATE TABLE IF NOT EXISTS materials (
                id INT AUTO_INCREMENT PRIMARY KEY,
                project_id INT NOT NULL,
                name VARCHAR(255) NOT NULL,
                quantity DECIMAL(10, 2) NOT NULL,
                unit VARCHAR(50) NOT NULL,
                unit_price DECIMAL(10, 2) NOT NULL,
                supplier VARCHAR(255),
                date DATE NOT NULL,
                total_cost DECIMAL(10, 2) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS labour (
                id INT AUTO_INCREMENT PRIMARY KEY,
                project_id INT NOT NULL,
                worker_name VARCHAR(255) NOT NULL,
                labour_type ENUM('mason', 'helper') NOT NULL,
                description TEXT,
                days DECIMAL(10, 2) NOT NULL,
                rate_per_day DECIMAL(10, 2) NOT NULL,
                date DATE NOT NULL,
                total_cost DECIMAL(10, 2) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        // Migrate existing labour table if it has old columns
        try {
            const [columns] = await pool.query(`SHOW COLUMNS FROM labour LIKE 'hours'`);
            if (columns.length > 0) {
                // Old table structure exists, migrate it
                try {
                    await pool.query(`ALTER TABLE labour ADD COLUMN labour_type ENUM('mason', 'helper') DEFAULT 'mason' AFTER worker_name`);
                } catch (e) {
                    // Column might already exist
                }
                try {
                    await pool.query(`ALTER TABLE labour ADD COLUMN days DECIMAL(10, 2) AFTER labour_type`);
                } catch (e) {
                    // Column might already exist
                }
                try {
                    await pool.query(`ALTER TABLE labour ADD COLUMN rate_per_day DECIMAL(10, 2) AFTER days`);
                } catch (e) {
                    // Column might already exist
                }
                
                // Migrate data: convert hours to days (assuming 8 hours = 1 day)
                await pool.query(`
                    UPDATE labour 
                    SET days = hours / 8, 
                        rate_per_day = rate_per_hour * 8,
                        labour_type = 'mason'
                    WHERE days IS NULL OR rate_per_day IS NULL
                `);
                
                // Drop old columns
                try {
                    await pool.query(`ALTER TABLE labour DROP COLUMN hours`);
                } catch (e) {
                    // Column might already be dropped
                }
                try {
                    await pool.query(`ALTER TABLE labour DROP COLUMN rate_per_hour`);
                } catch (e) {
                    // Column might already be dropped
                }
            }
        } catch (error) {
            // Table might not exist yet or migration already done
            console.log('Migration check:', error.message);
        }

        await pool.query(`
            CREATE TABLE IF NOT EXISTS payments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                project_id INT NOT NULL,
                amount DECIMAL(10, 2) NOT NULL,
                date DATE NOT NULL,
                payment_method VARCHAR(100),
                payment_type ENUM('from_owner', 'to_labour') DEFAULT 'from_owner',
                description TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        // Add payment_type column if it doesn't exist (migration)
        try {
            const [columns] = await pool.query(`SHOW COLUMNS FROM payments LIKE 'payment_type'`);
            if (columns.length === 0) {
                await pool.query(`
                    ALTER TABLE payments 
                    ADD COLUMN payment_type ENUM('from_owner', 'to_labour') DEFAULT 'from_owner' AFTER payment_method
                `);
            }
        } catch (error) {
            // Column might already exist or table doesn't exist yet
            console.log('Payment migration check:', error.message);
        }

        await pool.query(`
            CREATE TABLE IF NOT EXISTS reminders (
                id INT AUTO_INCREMENT PRIMARY KEY,
                project_id INT NOT NULL,
                type VARCHAR(50) NOT NULL,
                title VARCHAR(255) NOT NULL,
                description TEXT,
                due_date DATE NOT NULL,
                completed TINYINT(1) DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS expenses (
                id INT AUTO_INCREMENT PRIMARY KEY,
                project_id INT NOT NULL,
                expense_type ENUM('food', 'transport') NOT NULL,
                amount DECIMAL(10, 2) NOT NULL,
                date DATE NOT NULL,
                description TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS work_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                project_id INT NOT NULL,
                period ENUM('daily', 'weekly') NOT NULL,
                date DATE NOT NULL,
                note TEXT NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
        `);

        console.log('Database tables initialized successfully');
    } catch (error) {
        console.error('Error initializing database:', error);
        throw error;
    }
}

// Helper function to execute queries (compatible with existing route code)
function getDB() {
    return {
        // For SELECT queries returning multiple rows
        all: async (query, params = []) => {
            try {
                const [rows] = await pool.query(query, params);
                return [null, rows];
            } catch (error) {
                return [error, null];
            }
        },
        // For SELECT queries returning single row
        get: async (query, params = []) => {
            try {
                const [rows] = await pool.query(query, params);
                return [null, rows[0] || null];
            } catch (error) {
                return [error, null];
            }
        },
        // For INSERT, UPDATE, DELETE queries
        run: async (query, params = []) => {
            try {
                const [result] = await pool.query(query, params);
                return {
                    lastID: result.insertId,
                    changes: result.affectedRows,
                    error: null
                };
            } catch (error) {
                return {
                    lastID: null,
                    changes: 0,
                    error: error
                };
            }
        },
        // Direct query method
        query: async (query, params = []) => {
            return pool.query(query, params);
        }
    };
}

module.exports = {
    getDB,
    initializeDatabase,
    pool
};
