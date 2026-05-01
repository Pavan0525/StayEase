const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname,'public')));

// Database Auto-Setup logic
async function initDatabase() {
    const mysql = require('mysql2/promise');
    let connection;
    try {
       connection = await mysql.createConnection({
    host: process.env.DB_HOST || '127.0.0.1',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    port: process.env.DB_PORT || 3307   // 🔥 ADD THIS LINE
});
        
        await connection.query('CREATE DATABASE IF NOT EXISTS hostel_management');
        await connection.query('USE hostel_management');

        await connection.query(`CREATE TABLE IF NOT EXISTS hostel (
            Hostel_ID INT AUTO_INCREMENT PRIMARY KEY,
            Hostel_Name VARCHAR(50) NOT NULL,
            Type VARCHAR(20) NOT NULL,
            Location VARCHAR(50)
        )`);

        await connection.query(`CREATE TABLE IF NOT EXISTS student (
            Student_ID VARCHAR(20) PRIMARY KEY,
            Name VARCHAR(50) NOT NULL,
            DOB DATE,
            Gender VARCHAR(10),
            Year INT,
            Password VARCHAR(255) NOT NULL,
            Father_Name VARCHAR(100),
            Father_Phone VARCHAR(20),
            Mother_Name VARCHAR(100),
            Mother_Phone VARCHAR(20)
        )`);

        await connection.query(`CREATE TABLE IF NOT EXISTS student_phone (
            Student_ID VARCHAR(20),
            Phone_No VARCHAR(15) NOT NULL,
            PRIMARY KEY (Student_ID, Phone_No),
            FOREIGN KEY (Student_ID) REFERENCES student(Student_ID) ON DELETE CASCADE
        )`);

        await connection.query(`CREATE TABLE IF NOT EXISTS warden (
            Warden_ID INT AUTO_INCREMENT PRIMARY KEY,
            Name VARCHAR(50) NOT NULL,
            Phone VARCHAR(15),
            Gender VARCHAR(10),
            Experience INT,
            Hostel_ID INT,
            FOREIGN KEY (Hostel_ID) REFERENCES hostel(Hostel_ID)
        )`);

        await connection.query(`CREATE TABLE IF NOT EXISTS room (
            Room_ID INT AUTO_INCREMENT PRIMARY KEY,
            Room_No VARCHAR(10) NOT NULL,
            Capacity INT NOT NULL,
            Floor INT,
            Status VARCHAR(20) DEFAULT 'Available',
            Hostel_ID INT,
            FOREIGN KEY (Hostel_ID) REFERENCES hostel(Hostel_ID)
        )`);

        await connection.query(`CREATE TABLE IF NOT EXISTS room_allocation (
            Allocation_ID INT AUTO_INCREMENT PRIMARY KEY,
            Student_ID VARCHAR(20),
            Room_ID INT,
            Start_Date DATE NOT NULL,
            End_Date DATE,
            FOREIGN KEY (Student_ID) REFERENCES student(Student_ID) ON DELETE CASCADE,
            FOREIGN KEY (Room_ID) REFERENCES room(Room_ID)
        )`);

        await connection.query(`CREATE TABLE IF NOT EXISTS payment (
            Payment_ID INT AUTO_INCREMENT PRIMARY KEY,
            Amount DECIMAL(10,2) NOT NULL,
            Payment_Date DATE NOT NULL,
            Payment_Mode VARCHAR(20),
            Status VARCHAR(20) DEFAULT 'Pending',
            Student_ID VARCHAR(20),
            FOREIGN KEY (Student_ID) REFERENCES student(Student_ID) ON DELETE CASCADE
        )`);

        await connection.query(`CREATE TABLE IF NOT EXISTS mess (
            Mess_ID INT AUTO_INCREMENT PRIMARY KEY,
            Name VARCHAR(50) NOT NULL,
            Type VARCHAR(20) NOT NULL,
            Monthly_Fee DECIMAL(8,2) NOT NULL
        )`);

        await connection.query(`CREATE TABLE IF NOT EXISTS student_mess (
            Student_ID VARCHAR(20),
            Mess_ID INT,
            Start_Date DATE,
            PRIMARY KEY (Student_ID, Mess_ID),
            FOREIGN KEY (Student_ID) REFERENCES student(Student_ID) ON DELETE CASCADE,
            FOREIGN KEY (Mess_ID) REFERENCES mess(Mess_ID)
        )`);

        await connection.query(`CREATE TABLE IF NOT EXISTS admin (
            Admin_ID INT AUTO_INCREMENT PRIMARY KEY,
            Username VARCHAR(50) NOT NULL UNIQUE,
            Password VARCHAR(255) NOT NULL,
            Name VARCHAR(100),
            Created_At DATETIME DEFAULT NOW()
        )`);

        await connection.query(`CREATE TABLE IF NOT EXISTS booking_requests (
            Request_ID INT AUTO_INCREMENT PRIMARY KEY,
            Student_ID VARCHAR(20),
            Hostel_ID INT,
            Room_ID INT,
            Mess_ID INT,
            Request_Date DATETIME DEFAULT NOW(),
            Status VARCHAR(20) DEFAULT 'Pending',
            FOREIGN KEY (Student_ID) REFERENCES student(Student_ID) ON DELETE CASCADE,
            FOREIGN KEY (Hostel_ID) REFERENCES hostel(Hostel_ID),
            FOREIGN KEY (Room_ID) REFERENCES room(Room_ID),
            FOREIGN KEY (Mess_ID) REFERENCES mess(Mess_ID)
        )`);

        // Insert sample data
        await connection.query(`INSERT IGNORE INTO hostel (Hostel_ID, Hostel_Name, Type, Location) VALUES (1,'A Block','Boys','North Campus'), (2,'B Block','Girls','South Campus')`);
        await connection.query(`INSERT IGNORE INTO room (Room_ID, Room_No, Capacity, Floor, Status, Hostel_ID) VALUES (1,'A101',4,1,'Available',1), (2,'A102',4,1,'Available',1), (3,'A201',4,2,'Available',1), (4,'A202',4,2,'Available',1), (5,'A301',4,3,'Available',1), (6,'B101',3,1,'Available',2), (7,'B102',3,1,'Available',2), (8,'B201',3,2,'Available',2), (9,'B202',3,2,'Available',2), (10,'B301',3,3,'Available',2)`);
        await connection.query(`INSERT IGNORE INTO mess (Mess_ID, Name, Type, Monthly_Fee) VALUES (1,'A Block Mess','Veg',3000.00), (2,'B Block Mess','Non-Veg',3500.00)`);
        await connection.query(`INSERT IGNORE INTO warden (Warden_ID, Name, Phone, Gender, Experience, Hostel_ID) VALUES (1,'Mr. Suresh','9876543210','Male',10,1), (2,'Ms. Lakshmi','9123456780','Female',8,2)`);
        
        const bcrypt = require('bcryptjs');
        const hashR = await bcrypt.hash('rahul123', 10);
        const hashA = await bcrypt.hash('anita123', 10);
        await connection.query(`INSERT IGNORE INTO student (Student_ID, Name, DOB, Gender, Year, Password) VALUES ('S001','Rahul Kumar','2004-05-10','Male',2,?), ('S002','Anita Sharma','2003-11-22','Female',3,?)`, [hashR, hashA]);
        await connection.query(`INSERT IGNORE INTO student_phone VALUES ('S001','9876543210'), ('S002','9123456780')`);

        const hashAdmin = await bcrypt.hash('admin123', 10);
        await connection.query(`INSERT IGNORE INTO admin (Username, Password, Name) VALUES (?, ?, ?)`, ['admin', hashAdmin, 'HMS Admin']);

        console.log('✅ Database connected successfully!');
        console.log('✅ Tables created/verified!');
        console.log('✅ Sample data inserted!');
        console.log('✅ Admin account ready!');
    } catch(err) {
        require('fs').writeFileSync('err.log', err.stack);
        console.error('❌ Database connection failed:', err.message);
        process.exit(1);
    } finally {
        if(connection) await connection.end();
    }
}

// Routes
// We require after DB setup theoretically, but dynamically mapping works inside handles.
app.use('/api/auth',    require('./routes/auth'));
app.use('/api/student', require('./routes/student'));
app.use('/api/booking', require('./routes/booking'));
app.use('/api/payment', require('./routes/payment'));
app.use('/api/admin',   require('./routes/admin'));
app.use('/api/public',  require('./routes/public'));

// Health check endpoint
const db = require('./config/db');
app.get('/api/health', async (req, res) => {
  try {
    await db.query('SELECT 1');
    res.json({
      status: 'ok',
      database: 'connected',
      server: 'running',
      timestamp: new Date(),
      message: 'HMS Server is running perfectly!'
    });
  } catch(err) {
    res.status(500).json({
      status: 'error',
      database: 'disconnected',
      error: err.message
    });
  }
});

// Serve index.html for root
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server after DB init
initDatabase().then(() => {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => {
    console.log('');
    console.log('╔════════════════════════════════╗');
    console.log('║   HMS Server Running!          ║');
    console.log(`║   http://localhost:${PORT}        ║`);
    console.log('║   Admin: admin / admin123      ║');
    console.log('╚════════════════════════════════╝');
    console.log('');
  });
});
