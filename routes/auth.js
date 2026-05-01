const express = require('express');
const router = express.Router();
const db = require('../config/db');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

router.post('/student-register', async (req, res) => {
    try {
        const { Student_ID, Name, DOB, Gender, Year, Phone, Password, ConfirmPassword, Father_Name, Father_Phone, Mother_Name, Mother_Phone } = req.body;

        if(!Student_ID || !Name || !DOB || !Gender || !Year || !Phone || !Password || !ConfirmPassword || !Father_Name || !Father_Phone || !Mother_Name || !Mother_Phone) {
            return res.status(400).json({ success: false, message: "All fields are required" });
        }
        if(Password !== ConfirmPassword) {
            return res.status(400).json({ success: false, message: "Passwords do not match" });
        }
        if(Password.length < 6) {
            return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
        }
        if(!/^\d{10}$/.test(Phone)) {
            return res.status(400).json({ success: false, message: "Phone number must be 10 digits" });
        }

        const [existing] = await db.query('SELECT Student_ID FROM student WHERE Student_ID = ?', [Student_ID]);
        if(existing.length > 0) {
            return res.status(400).json({ success: false, message: "Student ID already exists. Please choose a different ID." });
        }

        const hash = await bcrypt.hash(Password, 10);

        const conn = await db.getConnection();
        await conn.beginTransaction();
        try {
            await conn.query('INSERT INTO student (Student_ID, Name, DOB, Gender, Year, Password, Father_Name, Father_Phone, Mother_Name, Mother_Phone) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', 
                [Student_ID, Name, DOB, Gender, Year, hash, Father_Name, Father_Phone, Mother_Name, Mother_Phone]);
            await conn.query('INSERT INTO student_phone (Student_ID, Phone_No) VALUES (?, ?)', 
                [Student_ID, Phone]);
            await conn.commit();
            conn.release();

            res.json({
                success: true,
                message: "Account created successfully!",
                student: { Student_ID, Name }
            });
        } catch(e) {
            await conn.rollback();
            conn.release();
            throw e;
        }
    } catch(err) {
        console.error('Error:', err.message);
        res.status(500).json({ success: false, message: 'Server error. Please try again.', error: err.message });
    }
});

router.post('/student-login', async (req, res) => {
    try {
        const { studentId, password } = req.body;
        const [rows] = await db.query('SELECT * FROM student WHERE Student_ID = ?', [studentId]);
        if(rows.length === 0) {
            return res.status(400).json({ success: false, message: "Student ID not found" });
        }
        const student = rows[0];
        
        const isMatch = await bcrypt.compare(password, student.Password);
        if(!isMatch) {
            return res.status(400).json({ success: false, message: "Incorrect password" });
        }

        const token = jwt.sign(
            { id: student.Student_ID, role: 'student' },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            success: true,
            message: "Login successful",
            token,
            student: { Student_ID: student.Student_ID, Name: student.Name }
        });
    } catch(err) {
        console.error('Error:', err.message);
        res.status(500).json({ success: false, message: 'Server error. Please try again.', error: err.message });
    }
});

router.post('/admin-login', async (req, res) => {
    try {
        const { username, password } = req.body;
        const [rows] = await db.query('SELECT * FROM admin WHERE Username = ?', [username]);
        if(rows.length === 0) {
            return res.status(400).json({ success: false, message: "Admin not found" });
        }
        const admin = rows[0];

        const isMatch = await bcrypt.compare(password, admin.Password);
        if(!isMatch) {
            return res.status(400).json({ success: false, message: "Incorrect password" });
        }

        const token = jwt.sign(
            { id: admin.Admin_ID, role: 'admin' },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.json({
            success: true,
            message: "Admin login successful",
            token,
            admin: { Admin_ID: admin.Admin_ID, Name: admin.Name }
        });
    } catch(err) {
        console.error('Error:', err.message);
        res.status(500).json({ success: false, message: 'Server error. Please try again.', error: err.message });
    }
});

module.exports = router;
