const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'honey.db');
const db = new sqlite3.Database(dbPath);

console.log('=== Checking Areas Table Schema ===\n');

db.all("PRAGMA table_info(areas)", [], (err, columns) => {
    if (err) {
        console.error('Error:', err);
        db.close();
        return;
    }

    console.log('Columns in areas table:\n');
    columns.forEach(col => {
        console.log(`${col.cid}: ${col.name} (${col.type})`);
    });

    db.close();
});
