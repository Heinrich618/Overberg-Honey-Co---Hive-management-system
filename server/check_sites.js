const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'honey.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err);
        process.exit(1);
    }
});

db.all("SELECT id, farmId, siteNumber, latitude, longitude FROM sites", [], (err, rows) => {
    if (err) {
        throw err;
    }
    console.log('Total sites:', rows.length);
    const sitesWithCoords = rows.filter(r => r.latitude && r.longitude);
    console.log('Sites with coordinates:', sitesWithCoords.length);
    if (sitesWithCoords.length > 0) {
        console.log('Sample site:', sitesWithCoords[0]);
    } else {
        console.log('No sites have coordinates.');
    }
    db.close();
});
