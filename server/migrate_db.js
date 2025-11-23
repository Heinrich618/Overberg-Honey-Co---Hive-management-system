const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'honey.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err);
        process.exit(1);
    }
});

db.serialize(() => {
    console.log('Checking for latitude column...');
    db.run("ALTER TABLE sites ADD COLUMN latitude REAL", (err) => {
        if (err && err.message.includes('duplicate column')) {
            console.log('Latitude column already exists.');
        } else if (err) {
            console.error('Error adding latitude:', err.message);
        } else {
            console.log('Added latitude column.');
        }
    });

    console.log('Checking for longitude column...');
    db.run("ALTER TABLE sites ADD COLUMN longitude REAL", (err) => {
        if (err && err.message.includes('duplicate column')) {
            console.log('Longitude column already exists.');
        } else if (err) {
            console.error('Error adding longitude:', err.message);
        } else {
            console.log('Added longitude column.');
        }
    });

    // Add some dummy coordinates to the first few sites
    console.log('Adding dummy coordinates to first 5 sites...');
    db.all("SELECT id FROM sites LIMIT 5", [], (err, rows) => {
        if (err) {
            console.error('Error getting sites:', err);
            return;
        }

        const baseLat = -34.5363;
        const baseLng = 20.0403;

        rows.forEach((row, index) => {
            const lat = baseLat + (Math.random() * 0.1 - 0.05);
            const lng = baseLng + (Math.random() * 0.1 - 0.05);

            db.run("UPDATE sites SET latitude = ?, longitude = ? WHERE id = ?", [lat, lng, row.id], (err) => {
                if (err) console.error('Error updating site ' + row.id, err);
                else console.log(`Updated site ${row.id} with coords: ${lat}, ${lng}`);
            });
        });
    });
});

// Wait a bit for async operations then close
setTimeout(() => {
    db.close();
    console.log('Done.');
}, 2000);
