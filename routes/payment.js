const express = require('express');
const router = express.Router();
const db = require('../config/db');
const auth = require('../middleware/authMiddleware');

router.get('/history', auth, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM payment WHERE Student_ID = ? ORDER BY Payment_Date DESC', [req.user.id]);
        res.json(rows);
    } catch(err) { res.status(500).json({error: err.message}); }
});

router.get('/invoice', auth, async (req, res) => {
    try {
        // 1. Get room fee
        const [roomAlloc] = await db.query(`
            SELECT r.Room_Type, r.Has_AC 
            FROM room_allocation ra
            JOIN room r ON ra.Room_ID = r.Room_ID
            WHERE ra.Student_ID = ? AND ra.End_Date IS NULL`, [req.user.id]);
        
        let roomFee = 0;
        let roomLabel = 'No room allocated';
        if (roomAlloc.length > 0) {
            const { Room_Type, Has_AC } = roomAlloc[0];
            const type = Room_Type || '4-Sharing';
            if (type.includes('2')) roomFee = Has_AC ? 45000 : 35000;
            else if (type.includes('3')) roomFee = Has_AC ? 30000 : 25000;
            else roomFee = Has_AC ? 25000 : 20000;
            roomLabel = `${type} (${Has_AC ? 'AC' : 'Non-AC'})`;
        }

        // 2. Get mess fee
        const [messSub] = await db.query(`
            SELECT m.Monthly_Fee, m.Type 
            FROM student_mess sm
            JOIN mess m ON sm.Mess_ID = m.Mess_ID
            WHERE sm.Student_ID = ?`, [req.user.id]);
        
        let messFee = 0;
        let messLabel = 'No mess subscription';
        if (messSub.length > 0) {
            messFee = messSub[0].Monthly_Fee;
            messLabel = `${messSub[0].Type} Mess`;
        }

        res.json({
            roomLabel,
            roomFee,
            messLabel,
            messFee,
            totalAmount: Number(roomFee) + Number(messFee)
        });
    } catch(err) { res.status(500).json({error: err.message}); }
});

router.post('/make-payment', auth, async (req, res) => {
    try {
        const { amount, paymentMode } = req.body;
        const [result] = await db.query(
            'INSERT INTO payment (Amount, Payment_Date, Payment_Mode, Status, Student_ID) VALUES (?, NOW(), ?, "Paid", ?)',
            [amount, paymentMode, req.user.id]
        );
        res.status(201).json({ message: 'Payment successful', paymentId: result.insertId });
    } catch(err) { res.status(500).json({error: err.message}); }
});

router.get('/receipt/:paymentId', auth, async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM payment WHERE Payment_ID = ? AND Student_ID = ?', [req.params.paymentId, req.user.id]);
        if(rows.length === 0) return res.status(404).json({message: 'Receipt not found'});
        res.json(rows[0]);
    } catch(err) { res.status(500).json({error: err.message}); }
});

module.exports = router;
