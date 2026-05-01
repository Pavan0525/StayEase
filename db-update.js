const db = require('./config/db');

async function run() {
    try {
        await db.query(`
            ALTER TABLE room 
            ADD COLUMN IF NOT EXISTS Room_Type VARCHAR(50) DEFAULT 'Standard', 
            ADD COLUMN IF NOT EXISTS Has_AC BOOLEAN DEFAULT FALSE
        `);
        await db.query(`
            CREATE TABLE IF NOT EXISTS notices (
                Notice_ID INT AUTO_INCREMENT PRIMARY KEY, 
                Title VARCHAR(255), 
                Content TEXT, 
                Date_Posted DATETIME DEFAULT NOW()
            )
        `);
        await db.query(`
            CREATE TABLE IF NOT EXISTS instructions (
                Instruction_ID INT AUTO_INCREMENT PRIMARY KEY, 
                Content TEXT, 
                Date_Updated DATETIME DEFAULT NOW()
            )
        `);
        await db.query(`
            CREATE TABLE IF NOT EXISTS complaints (
                Complaint_ID INT AUTO_INCREMENT PRIMARY KEY,
                Student_ID VARCHAR(20),
                Subject VARCHAR(255),
                Description TEXT,
                Date_Filed DATETIME DEFAULT NOW(),
                Status VARCHAR(20) DEFAULT 'Open',
                Admin_Remark TEXT,
                FOREIGN KEY (Student_ID) REFERENCES student(Student_ID) ON DELETE CASCADE
            )
        `);
        console.log('Database updated successfully');
    } catch (err) {
        if (err.code === 'ER_DUP_FIELDNAME') {
            console.log('Database already has these columns');
        } else {
            console.error('Database update failed:', err.message);
        }
    } finally {
        process.exit(0);
    }
}
run();
