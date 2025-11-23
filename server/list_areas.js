const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'honey.db');
const db = new sqlite3.Database(dbPath);

console.log('=== Listing All Areas ===\n');

db.all("SELECT * FROM areas", [], (err, rows) => {
    if (err) {
        console.error('Error:', err);
        db.close();
        return;
    }

    console.log(`Found ${rows.length} areas:`);
    rows.forEach(row => {
        console.log(`${row.id}: ${row.name}`);
    });

    db.close();
});
