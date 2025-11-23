const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'honey.db');
const db = new sqlite3.Database(dbPath);

console.log('Checking records in database...\n');

db.all("SELECT id, farmId, siteId, timestamp, capturedBy, supersHarvested, activeHives FROM records ORDER BY timestamp DESC LIMIT 10", [], (err, rows) => {
    if (err) {
        console.error('Error:', err.message);
        db.close();
        return;
    }

    console.log(`Total records found: ${rows.length}`);
    console.log('\nRecent records:');
    rows.forEach((row, idx) => {
        console.log(`${idx + 1}. Farm ${row.farmId}, Site ${row.siteId} - ${row.capturedBy} - ${row.timestamp}`);
    });

    db.close();
});
