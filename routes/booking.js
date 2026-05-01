const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/authMiddleware');

router.get('/hostels', auth, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM hostel');
        res.json(rows);
    } catch(err) { res.status(500).json({error: err.message}); }
});

router.get('/rooms/:hostelId', auth, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT r.*, 
            (SELECT COUNT(*) FROM room_allocation ra WHERE ra.Room_ID = r.Room_ID AND ra.End_Date IS NULL) as current_occupancy,
            (SELECT COUNT(*) FROM booking_requests br WHERE br.Room_ID = r.Room_ID AND br.Status = 'Pending') as pending_requests
            FROM room r 
            WHERE r.Hostel_ID = ?`, 
        [req.params.hostelId]);
        res.json(rows);
    } catch(err) { res.status(500).json({error: err.message}); }
});

router.get('/mess', auth, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM mess');
        res.json(rows);
    } catch(err) { res.status(500).json({error: err.message}); }
});

router.post('/request', auth, async (req, res) => {
    try {
        const { hostelId, roomId, messId } = req.body;

        // Check if student already has a pending or approved allocation
        const [existing] = await db.query('SELECT Status FROM booking_requests WHERE Student_ID = ? AND Status IN ("Pending", "Approved")', [req.user.id]);
        const [allocated] = await db.query('SELECT * FROM room_allocation WHERE Student_ID = ? AND End_Date IS NULL', [req.user.id]);
        
        if (existing.length > 0 || allocated.length > 0) {
            return res.status(400).json({ message: 'You already have a pending or active booking.' });
        }

        const [room] = await db.query(`
            SELECT Capacity, Status, 
            (SELECT COUNT(*) FROM room_allocation ra WHERE ra.Room_ID = r.Room_ID AND ra.End_Date IS NULL) as occupancy 
            FROM room r WHERE Room_ID = ?`, [roomId]);
        
        if (room.length === 0 || room[0].Status === 'Occupied' || room[0].occupancy >= room[0].Capacity) {
            return res.status(400).json({ message: 'Error: This room is already full or unavailable.' });
        }

        await db.query(
            'INSERT INTO booking_requests (Student_ID, Hostel_ID, Room_ID, Mess_ID) VALUES (?, ?, ?, ?)',
            [req.user.id, hostelId, roomId, messId || null]
        );
        res.status(201).json({ message: 'Booking requested successfully. Awaiting approval.' });
    } catch(err) { res.status(500).json({error: err.message}); }
});

router.get('/my-booking', auth, async (req, res) => {
    try {
        const [rows] = await db.query(`
            SELECT b.*, h.Hostel_Name, r.Room_No, r.Room_Type, r.Has_AC 
            FROM booking_requests b 
            JOIN hostel h ON b.Hostel_ID = h.Hostel_ID
            JOIN room r ON b.Room_ID = r.Room_ID
            WHERE b.Student_ID = ? 
            ORDER BY b.Request_Date DESC LIMIT 1`, [req.user.id]);
        res.json(rows[0] || null);
    } catch(err) { res.status(500).json({error: err.message}); }
});

router.delete('/request/:id', auth, async (req, res) => {
    try {
        const [request] = await db.query('SELECT Status FROM booking_requests WHERE Request_ID = ? AND Student_ID = ?', [req.params.id, req.user.id]);
        if (request.length === 0) return res.status(404).json({ message: 'Request not found.' });
        if (request[0].Status !== 'Pending') return res.status(400).json({ message: 'Only pending requests can be cancelled.' });

        await db.query('DELETE FROM booking_requests WHERE Request_ID = ?', [req.params.id]);
        res.json({ success: true, message: 'Booking request cancelled.' });
    } catch(err) { res.status(500).json({error: err.message}); }
});

module.exports = router;
