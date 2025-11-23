const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'honey.db');
const db = new sqlite3.Database(dbPath);

console.log('Adding notes column to records table...\n');

db.run("ALTER TABLE records ADD COLUMN notes TEXT", (err) => {
    if (err && err.message.includes('duplicate column')) {
        console.log('✓ notes column already exists');
    } else if (err) {
        console.error('Error adding notes column:', err.message);
    } else {
        console.log('✓ Added notes column to records table');
    }

    console.log('\n✅ Migration complete!');
    console.log('Employees can now add notes to their inspections.');
    db.close();
});
