const db = require('./config/db');

async function run() {
    try {
        const [rooms] = await db.query('SELECT Room_ID, Capacity FROM room');
        for (let r of rooms) {
            const [[{c}]] = await db.query('SELECT COUNT(*) as c FROM room_allocation WHERE Room_ID=? AND End_Date IS NULL', [r.Room_ID]);
            if (c >= r.Capacity) {
                await db.query("UPDATE room SET Status='Occupied' WHERE Room_ID=?", [r.Room_ID]);
            } else {
                await db.query("UPDATE room SET Status='Available' WHERE Room_ID=?", [r.Room_ID]);
            }
        }
        await db.query("UPDATE room SET Status='Available' WHERE Status='available'");
        await db.query("UPDATE room SET Status='Occupied' WHERE Status='occupied'");
        console.log('DB Fixed');
    } catch (e) {
        console.error(e);
    } finally {
        process.exit(0);
    }
}
run();
