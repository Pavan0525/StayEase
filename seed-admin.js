const db = require('./config/db');
const bcrypt = require('bcryptjs');

async function seed() {
    try {
        const hashed = await bcrypt.hash('admin123', 10);
        await db.query(`INSERT INTO admin (Username, Password, Name) VALUES ('admin', ?, 'HMS Admin') ON DUPLICATE KEY UPDATE Admin_ID=Admin_ID`, [hashed]);
        console.log('Admin account (admin / admin123) successfully seeded!');
    } catch(e) {
        console.log('Error seeding db:', e.message);
    }
    process.exit(0);
}
seed();
