const express = require('express');
const router = express.Router();
const db = require('../config/db');

router.get('/stats', async (req, res) => {
    try {
        const [[{students}]] = await db.query('SELECT COUNT(*) as students FROM student');
        const [[{rooms}]] = await db.query('SELECT COUNT(*) as rooms FROM room');
        // Correct logic: Count rooms that have at least one active allocation
        const [[{occupied}]] = await db.query('SELECT COUNT(DISTINCT Room_ID) as occupied FROM room_allocation WHERE End_Date IS NULL');
        const [[{pending}]] = await db.query('SELECT COUNT(*) as pending FROM booking_requests WHERE Status = "Pending"');
        const [[{complaints}]] = await db.query('SELECT COUNT(*) as complaints FROM complaints WHERE Status = "Open"');
        res.json({ students, rooms, occupied, pending, complaints });
    } catch(e) {
        res.status(500).json({ success: false, message: 'Server error.', error: e.message });
    }
});

router.get('/bookings', async (req, res) => {
    try {
        const [bookings] = await db.query(`
            SELECT b.*, s.Name as StudentName, h.Hostel_Name 
            FROM booking_requests b 
            JOIN student s ON b.Student_ID = s.Student_ID
            JOIN hostel h ON b.Hostel_ID = h.Hostel_ID
            WHERE b.Status = 'Pending'
        `);
        res.json(bookings);
    } catch(e) {
        res.status(500).json({ success: false, message: 'Server error.', error: e.message });
    }
});

router.put('/bookings/approve/:id', async (req, res) => {
    let conn;
    try {
        conn = await db.getConnection();
        await conn.beginTransaction();
        const requestId = req.params.id;
        
        const [requests] = await conn.query('SELECT * FROM booking_requests WHERE Request_ID = ?', [requestId]);
        if(requests.length === 0) throw new Error('Request not found');
        const reqData = requests[0];
        
        if(reqData.Status === 'Approved') throw new Error('Already approved');

        await conn.query('UPDATE booking_requests SET Status = "Approved" WHERE Request_ID = ?', [requestId]);
        await conn.query('INSERT INTO room_allocation (Student_ID, Room_ID, Start_Date) VALUES (?, ?, NOW())', 
            [reqData.Student_ID, reqData.Room_ID]);
        
        const [[allocCount]] = await conn.query('SELECT COUNT(*) as count FROM room_allocation WHERE Room_ID = ? AND End_Date IS NULL', [reqData.Room_ID]);
        const [[roomData]] = await conn.query('SELECT Capacity FROM room WHERE Room_ID = ?', [reqData.Room_ID]);
        if (allocCount.count >= roomData.Capacity) {
            await conn.query('UPDATE room SET Status = "Occupied" WHERE Room_ID = ?', [reqData.Room_ID]);
        }
        
        if(reqData.Mess_ID) {
            await conn.query('INSERT INTO student_mess (Student_ID, Mess_ID, Start_Date) VALUES (?, ?, NOW()) ON DUPLICATE KEY UPDATE Mess_ID=VALUES(Mess_ID)', [reqData.Student_ID, reqData.Mess_ID]);
        }
        
        await conn.commit(); 
        res.json({ success: true });
    } catch(e) { 
        if(conn) await conn.rollback(); 
        res.status(500).json({ success: false, message: 'Server error.', error: e.message }); 
    } finally {
        if(conn) conn.release();
    }
});

router.put('/bookings/reject/:id', async (req, res) => {
    try {
        await db.query('UPDATE booking_requests SET Status = "Rejected" WHERE Request_ID = ?', [req.params.id]);
        res.json({ success: true });
    } catch(e) { res.status(500).json({ success: false, message: 'Server error.', error: e.message }); }
});

router.get('/demo-stats', async (req, res) => {
    try {
        const [students] = await db.query('SELECT * FROM student LIMIT 5');
        const [[{rooms}]] = await db.query('SELECT COUNT(*) as rooms FROM room');
        const [[{total_payments}]] = await db.query('SELECT SUM(Amount) as total_payments FROM payment');
        const [[{mess_subs}]] = await db.query('SELECT COUNT(*) as mess_subs FROM student_mess');
        res.json({ 
            studentsCount: students.length, 
            rooms, 
            total_payments: total_payments || 0,
            mess_subs 
        });
    } catch(e) { res.status(500).json({ success: false, message: 'Server error.', error: e.message }); }
});

router.post('/demo-query', async (req, res) => {
    try {
        const { queryType } = req.body;
        let result = [];
        if(queryType === 'students') result = (await db.query('SELECT s.Student_ID, s.Name, s.Year, s.Father_Name, s.Father_Phone, s.Mother_Name, s.Mother_Phone, p.Phone_No FROM student s LEFT JOIN student_phone p ON s.Student_ID=p.Student_ID'))[0];
        if(queryType === 'rooms') result = (await db.query('SELECT r.Room_ID, r.Room_No, r.Capacity, r.Status, r.Room_Type, r.Has_AC, h.Hostel_Name FROM room r LEFT JOIN hostel h ON r.Hostel_ID = h.Hostel_ID'))[0];
        if(queryType === 'payments') result = (await db.query('SELECT Payment_Date, Amount, Payment_Mode, Status FROM payment'))[0];
        if(queryType === 'mess') result = (await db.query('SELECT s.Name, m.Name as MessName, sm.Start_Date FROM student_mess sm JOIN student s ON sm.Student_ID=s.Student_ID JOIN mess m ON sm.Mess_ID=m.Mess_ID'))[0];
        res.json({ success: true, data: result });
    } catch(e) { res.status(500).json({ success: false, message: 'Server error.', error: e.message }); }
});

router.delete('/student/:id', async (req, res) => {
    let conn;
    try {
        conn = await db.getConnection();
        await conn.beginTransaction();
        const sid = req.params.id;
        
        const [allocations] = await conn.query('SELECT Room_ID FROM room_allocation WHERE Student_ID = ? AND End_Date IS NULL', [sid]);
        if (allocations.length > 0) {
            await conn.query('UPDATE room SET Status = "Available" WHERE Room_ID = ?', [allocations[0].Room_ID]);
        }
        
        await conn.query('DELETE FROM room_allocation WHERE Student_ID = ?', [sid]);
        await conn.query('DELETE FROM student_mess WHERE Student_ID = ?', [sid]);
        await conn.query('DELETE FROM payment WHERE Student_ID = ?', [sid]);
        await conn.query('DELETE FROM booking_requests WHERE Student_ID = ?', [sid]);
        await conn.query('DELETE FROM student_phone WHERE Student_ID = ?', [sid]);
        await conn.query('DELETE FROM student WHERE Student_ID = ?', [sid]);

        await conn.commit();
        res.json({ success: true, message: 'Student deleted successfully' });
    } catch(e) {
        if(conn) await conn.rollback();
        res.status(500).json({ success: false, message: 'Server error.', error: e.message });
    } finally {
        if(conn) conn.release();
    }
});

router.put('/student/:id', async (req, res) => {
    let conn;
    try {
        const { Phone_No, Father_Name, Father_Phone, Mother_Name, Mother_Phone } = req.body;
        const sid = req.params.id;
        
        conn = await db.getConnection();
        await conn.beginTransaction();
        
        await conn.query('UPDATE student SET Father_Name=?, Father_Phone=?, Mother_Name=?, Mother_Phone=? WHERE Student_ID=?', 
            [Father_Name, Father_Phone, Mother_Name, Mother_Phone, sid]);
            
        if(Phone_No) {
            const [sp] = await conn.query('SELECT * FROM student_phone WHERE Student_ID=?', [sid]);
            if(sp.length > 0) {
                await conn.query('UPDATE student_phone SET Phone_No=? WHERE Student_ID=?', [Phone_No, sid]);
            } else {
                await conn.query('INSERT INTO student_phone (Student_ID, Phone_No) VALUES (?, ?)', [sid, Phone_No]);
            }
        }
        await conn.commit();
        res.json({ success: true, message: 'Student details updated' });
    } catch(e) {
        if(conn) await conn.rollback();
        res.status(500).json({ success: false, message: 'Server error.', error: e.message });
    } finally {
        if(conn) conn.release();
    }
});

router.delete('/room/:id', async (req, res) => {
    try {
        const rid = req.params.id;
        await db.query('DELETE FROM room_allocation WHERE Room_ID = ?', [rid]);
        await db.query('DELETE FROM booking_requests WHERE Room_ID = ?', [rid]);
        await db.query('DELETE FROM room WHERE Room_ID = ?', [rid]);
        res.json({ success: true, message: 'Room deleted successfully' });
    } catch(e) {
        res.status(500).json({ success: false, message: 'Server error.', error: e.message });
    }
});

// Notices
router.get('/notices', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM notices ORDER BY Date_Posted DESC');
        res.json(rows);
    } catch(e) { res.status(500).json({ error: e.message }); }
});

router.post('/notices', async (req, res) => {
    try {
        const { title, content } = req.body;
        await db.query('INSERT INTO notices (Title, Content) VALUES (?, ?)', [title, content]);
        res.json({ success: true });
    } catch(e) { res.status(500).json({ error: e.message }); }
});

router.delete('/notices/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM notices WHERE Notice_ID = ?', [req.params.id]);
        res.json({ success: true });
    } catch(e) { res.status(500).json({ error: e.message }); }
});

// Instructions
router.get('/instructions', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT * FROM instructions ORDER BY Date_Updated DESC LIMIT 1');
        res.json(rows[0] || { Content: '' });
    } catch(e) { res.status(500).json({ error: e.message }); }
});

router.post('/instructions', async (req, res) => {
    try {
        const { content } = req.body;
        await db.query('INSERT INTO instructions (Content) VALUES (?)', [content]);
        res.json({ success: true });
    } catch(e) { res.status(500).json({ error: e.message }); }
});

// Complaints management
router.get('/complaints', async (req, res) => {
    try {
        const [complaints] = await db.query(`
            SELECT c.*, s.Name as StudentName 
            FROM complaints c
            JOIN student s ON c.Student_ID = s.Student_ID
            ORDER BY Date_Filed DESC
        `);
        res.json(complaints);
    } catch(e) { res.status(500).json({ error: e.message }); }
});

router.put('/complaints/:id', async (req, res) => {
    try {
        const { status, remark } = req.body;
        await db.query('UPDATE complaints SET Status = ?, Admin_Remark = ? WHERE Complaint_ID = ?', 
            [status, remark, req.params.id]);
        res.json({ success: true });
    } catch(e) { res.status(500).json({ error: e.message }); }
});

// Wardens management
router.get('/wardens', async (req, res) => {
    try {
        const [rows] = await db.query('SELECT w.*, h.Hostel_Name FROM warden w LEFT JOIN hostel h ON w.Hostel_ID = h.Hostel_ID ORDER BY w.Warden_ID ASC');
        res.json(rows);
    } catch(e) { res.status(500).json({ error: e.message }); }
});

router.post('/wardens', async (req, res) => {
    try {
        const { Name, Phone, Gender, Experience, Hostel_ID } = req.body;
        await db.query('INSERT INTO warden (Name, Phone, Gender, Experience, Hostel_ID) VALUES (?, ?, ?, ?, ?)', 
            [Name, Phone, Gender, Experience, Hostel_ID || null]);
        res.json({ success: true });
    } catch(e) { res.status(500).json({ error: e.message }); }
});

router.delete('/wardens/:id', async (req, res) => {
    try {
        await db.query('DELETE FROM warden WHERE Warden_ID = ?', [req.params.id]);
        res.json({ success: true });
    } catch(e) { res.status(500).json({ error: e.message }); }
});

module.exports = router;
