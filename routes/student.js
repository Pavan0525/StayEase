const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/authMiddleware');

router.get('/profile', auth, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT s.Student_ID, s.Name, s.DOB, s.Gender, s.Year, p.Phone_No 
            FROM student s 
            LEFT JOIN student_phone p ON s.Student_ID = p.Student_ID 
            WHERE s.Student_ID = ?`, [req.user.id]);
        res.json(rows[0] || {});
    } catch(err) { res.status(500).json({error: err.message}); }
});

router.put('/profile/update', auth, async (req, res) => {
    res.json({message: 'Profile updated mock'});
});

router.get('/room', auth, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT r.*, h.Hostel_Name, ra.Start_Date 
            FROM room_allocation ra
            JOIN room r ON ra.Room_ID = r.Room_ID
            JOIN hostel h ON r.Hostel_ID = h.Hostel_ID
            WHERE ra.Student_ID = ? AND ra.End_Date IS NULL`, [req.user.id]);
        res.json({ room: rows[0] || null });
    } catch(err) { res.status(500).json({error: err.message}); }
});

router.get('/payments', auth, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM payment WHERE Student_ID = ? ORDER BY Payment_Date DESC', [req.user.id]);
        res.json(rows);
    } catch(err) { res.status(500).json({error: err.message}); }
});

router.get('/mess', auth, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT m.*, sm.Start_Date 
            FROM student_mess sm
            JOIN mess m ON sm.Mess_ID = m.Mess_ID
            WHERE sm.Student_ID = ?`, [req.user.id]);
        res.json({ mess: rows[0] || null });
    } catch(err) { res.status(500).json({error: err.message}); }
});

router.post('/complaint', auth, async (req, res) => {
    try {
        const { subject, description } = req.body;
        await db.query('INSERT INTO complaints (Student_ID, Subject, Description) VALUES (?, ?, ?)', 
            [req.user.id, subject, description]);
        res.json({ success: true, message: 'Complaint filed successfully' });
    } catch(err) { res.status(500).json({error: err.message}); }
});

router.get('/complaints', auth, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM complaints WHERE Student_ID = ? ORDER BY Date_Filed DESC', [req.user.id]);
        res.json(rows);
    } catch(err) { res.status(500).json({error: err.message}); }
});

router.get('/notices', auth, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM notices ORDER BY Date_Posted DESC');
        res.json(rows);
    } catch(err) { res.status(500).json({error: err.message}); }
});

router.get('/instructions', auth, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM instructions ORDER BY Date_Updated DESC LIMIT 1');
        res.json(rows[0] || { Content: 'No instructions provided yet.' });
    } catch(err) { res.status(500).json({error: err.message}); }
});

router.get('/wardens', auth, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT w.Name, w.Phone, w.Gender, w.Experience, h.Hostel_Name FROM warden w LEFT JOIN hostel h ON w.Hostel_ID = h.Hostel_ID');
        res.json(rows);
    } catch(err) { res.status(500).json({error: err.message}); }
});

module.exports = router;
