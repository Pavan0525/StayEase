const express = require('express');
const router = express.Router();
const db = require('../config/db');

router.get('/stats', async (req, res) => {
    try {
        const [[{rooms}]] = await db.query('SELECT COUNT(*) as rooms FROM room');
        const [[{students}]] = await db.query('SELECT COUNT(*) as students FROM student');
        const [[{messCount}]] = await db.query('SELECT COUNT(*) as messCount FROM mess');
        
        // Calculate real payment success rate based on 'Paid' status
        const [[{totalPayments}]] = await db.query('SELECT COUNT(*) as total FROM payment');
        const [[{paidPayments}]] = await db.query('SELECT COUNT(*) as paid FROM payment WHERE Status = "Paid"');
        
        const successRate = totalPayments > 0 ? Math.round((paidPayments / totalPayments) * 100) : 100;

        res.json({
            rooms,
            students,
            messCount,
            successRate
        });
    } catch(e) {
        res.status(500).json({ success: false, message: 'Server error.', error: e.message });
    }
});

module.exports = router;
