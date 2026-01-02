# Construction Management System

An automated web-based system for tracking materials costs, labour costs, and payments received from owners for construction projects.

## Features

- **Project Management**: Create and manage multiple construction projects
- **Materials Tracking**: Track materials with quantities, prices, and suppliers
- **Labour Cost Tracking**: Record worker hours and rates
- **Payment Tracking**: Track payments received from owners
- **Financial Reports**: View project summaries, profit/loss calculations
- **Invoice Generation**: Generate professional invoices
- **Data Export**: Export project data to CSV format

## Technology Stack

- **Backend**: Node.js with Express
- **Database**: MySQL
- **Frontend**: HTML, CSS, JavaScript (Vanilla JS)

## Prerequisites

- **Node.js** (v14 or higher) - Download from [nodejs.org](https://nodejs.org/)
- **MySQL** (v5.7 or higher, or MariaDB 10.2+) - Make sure MySQL is installed and running

## Installation

1. **Install Node.js** (if not already installed)
   - Download from [nodejs.org](https://nodejs.org/)

2. **Setup MySQL Database**
   
   Create a MySQL database for the application:
   ```sql
   CREATE DATABASE construction_db;
   ```
   
   Or the database will be created automatically when you first run the application.

3. **Configure Database Connection**
   
   A `.env` file has been created in the root directory with your MySQL credentials. The application will automatically load these settings.
   
   If you need to change the database connection, edit the `.env` file:
   ```
   DB_HOST=localhost
   DB_USER=root
   DB_PASSWORD=your_password
   DB_NAME=construction_db
   ```
   
   **Note**: The `.env` file is already configured with your MySQL password and is excluded from git for security.

4. **Install Dependencies**
   ```bash
   npm install
   ```

5. **Start the Server**
   ```bash
   npm start
   ```
   
   Or for development with auto-reload:
   ```bash
   npm run dev
   ```

6. **Access the Application**
   - Open your browser and navigate to: `http://localhost:3000`
   - The database tables will be created automatically on first run

## Usage

### Getting Started

1. **Create a Project**
   - Click "New Project" button
   - Fill in project details (name, address, owner name, etc.)
   - Save the project

2. **Select a Project**
   - Use the dropdown in the header to select an active project
   - All data entry will be linked to the selected project

### Adding Materials

1. Go to the "Materials" tab
2. Click "Add Material"
3. Fill in:
   - Material name
   - Quantity and unit
   - Unit price
   - Supplier (optional)
   - Date
4. Total cost is calculated automatically

### Adding Labour Entries

1. Go to the "Labour" tab
2. Click "Add Labour Entry"
3. Fill in:
   - Worker name
   - Work description
   - Hours worked
   - Rate per hour
   - Date
4. Total cost is calculated automatically

### Recording Payments

1. Go to the "Payments" tab
2. Click "Add Payment"
3. Fill in:
   - Amount
   - Date
   - Payment method
   - Description (optional)

### Viewing Reports

1. Go to the "Reports" tab
2. View project summary with:
   - Total materials cost
   - Total labour cost
   - Total payments received
   - Profit/Loss calculation
   - Balance

### Generating Invoices

1. Go to the "Reports" tab
2. Click "Generate Invoice"
3. A printable invoice will open in a new window
4. Includes all materials and labour breakdown

### Exporting Data

1. Go to the "Reports" tab
2. Click "Export Data"
3. A CSV file will be downloaded with all project data

## Database

The MySQL database tables are automatically created when you first run the application. Make sure MySQL is running and accessible with the credentials you've configured.

### Database Schema

- **projects**: Stores project information
- **materials**: Stores material entries with costs
- **labour**: Stores labour entries with costs
- **payments**: Stores payment records
- **reminders**: Stores reminders for payments and milestones

### Database Connection

The application uses a connection pool for efficient database access. Connection settings can be configured via environment variables or by modifying `backend/models/database.js`.

## Project Structure

```
building-pos/
├── backend/
│   ├── server.js          # Express server
│   ├── routes/            # API routes
│   ├── models/           # Database models
│   └── data/             # SQLite database (auto-created)
├── frontend/
│   ├── index.html        # Main HTML file
│   ├── css/              # Stylesheets
│   └── js/               # JavaScript files
├── package.json          # Dependencies
└── README.md            # This file
```

## API Endpoints

### Projects
- `GET /api/projects` - Get all projects
- `GET /api/projects/:id` - Get single project
- `POST /api/projects` - Create project
- `PUT /api/projects/:id` - Update project
- `DELETE /api/projects/:id` - Delete project

### Materials
- `GET /api/materials/project/:projectId` - Get materials for project
- `POST /api/materials` - Create material entry
- `PUT /api/materials/:id` - Update material entry
- `DELETE /api/materials/:id` - Delete material entry

### Labour
- `GET /api/labour/project/:projectId` - Get labour entries for project
- `POST /api/labour` - Create labour entry
- `PUT /api/labour/:id` - Update labour entry
- `DELETE /api/labour/:id` - Delete labour entry

### Payments
- `GET /api/payments/project/:projectId` - Get payments for project
- `POST /api/payments` - Create payment entry
- `PUT /api/payments/:id` - Update payment entry
- `DELETE /api/payments/:id` - Delete payment entry

### Reports
- `GET /api/reports/project/:projectId/summary` - Get project summary
- `GET /api/reports/all-projects` - Get all projects summary

## Troubleshooting

### Port Already in Use
If port 3000 is already in use, you can change it by setting the PORT environment variable:
```bash
PORT=3001 npm start
```

### MySQL Connection Issues

**Error: "Error connecting to MySQL"**
- Make sure MySQL server is running
- Verify your MySQL credentials (host, user, password)
- Check if the database exists or if you have permission to create it
- Try connecting manually with MySQL client to verify credentials

**Error: "Access denied for user"**
- Check your MySQL username and password
- Ensure the user has CREATE DATABASE privileges
- Verify the user can connect from localhost

**Error: "Can't connect to MySQL server"**
- Make sure MySQL service is running
- Check if MySQL is listening on the correct port (default: 3306)
- Verify firewall settings allow connections

### Database Reset
If you need to reset the database, you can drop and recreate it:
```sql
DROP DATABASE construction_db;
CREATE DATABASE construction_db;
```
Then restart the application to recreate all tables.

## Future Enhancements

- Reminders system for payment due dates
- Material stock management
- Multiple user support
- Mobile app version
- Cloud backup/sync

## License

ISC

## Support

For issues or questions, please check the code comments or create an issue in the repository.

