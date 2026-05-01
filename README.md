# Hostel Management System — HMS
SRM Institute of Science and Technology
Department of Computer Science Engineering
21CSC205P Database Management Systems

## Prerequisites
- Node.js (v18 or above)
- XAMPP (for MySQL database)

## Setup Steps

### Step 1: Start XAMPP
- Open XAMPP Control Panel
- Click START next to Apache
- Click START next to MySQL
- Both should show green status

### Step 2: Install Dependencies
Open terminal in project folder:
npm install

### Step 3: Start Server
node server.js

You should see:
✅ Database connected successfully!
✅ Tables created/verified!
✅ Sample data inserted!
✅ Admin account ready!
╔════════════════════════════════╗
║   HMS Server Running!         ║
║   http://localhost:3000       ║
╚════════════════════════════════╝

### Step 4: Open Browser
http://localhost:3000

### Default Login Credentials

| Role    | Username/ID | Password  |
|---------|-------------|-----------|
| Admin   | admin       | admin123  |
| Student | S001        | rahul123  |
| Student | S002        | anita123  |

### Test Database Connectivity
http://localhost:3000/api/health
http://localhost:3000/db-demo.html

## Pages
| Page              | URL                           |
|-------------------|-------------------------------|
| Landing           | /                             |
| Student Login     | /login.html                   |
| Student Register  | /register.html                |
| Student Dashboard | /dashboard.html               |
| Room Booking      | /booking.html                 |
| Fee Payment       | /payment.html                 |
| Admin Login       | /admin/admin-login.html       |
| Admin Dashboard   | /admin/admin-dashboard.html   |
| DB Demo           | /db-demo.html                 |
