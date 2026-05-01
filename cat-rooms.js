const db = require('./config/db');

async function run() {
    try {
        await db.query("UPDATE room SET Room_Type='4-Sharing', Has_AC=1 WHERE Room_No IN ('A101', 'A201')");
        await db.query("UPDATE room SET Room_Type='4-Sharing', Has_AC=0 WHERE Room_No='A102'");
        await db.query("UPDATE room SET Room_Type='3-Sharing', Has_AC=1 WHERE Room_No='B201'");
        await db.query("UPDATE room SET Room_Type='3-Sharing', Has_AC=0 WHERE Room_No IN ('B101', 'B102', 'B202', 'B301')");
        // Categorize others as 2-sharing for diversity
        await db.query("UPDATE room SET Room_Type='2-Sharing', Has_AC=1 WHERE Room_No='B101' AND Hostel_ID=2"); // Assuming more than 1 block
        console.log('Rooms categorized successfully');
    } catch (err) {
        console.error('Update failed:', err.message);
    } finally {
        process.exit(0);
    }
}
run();
