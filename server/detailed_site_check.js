const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'honey.db');
const db = new sqlite3.Database(dbPath);

console.log('=== DETAILED Site Check ===\n');

db.all("SELECT * FROM sites ORDER BY id DESC LIMIT 3", [], (err, sites) => {
    if (err) {
        console.error('Error:', err);
        db.close();
        return;
    }

    console.log(`Found ${sites.length} most recent sites:\n`);

    sites.forEach((site, index) => {
        console.log(`--- Site ${index + 1} ---`);
        console.log(JSON.stringify(site, null, 2));
        console.log('');

        // Check if coordinates are valid
        const hasLat = site.latitude !== null && site.latitude !== undefined && !isNaN(site.latitude);
        const hasLng = site.longitude !== null && site.longitude !== undefined && !isNaN(site.longitude);

        if (hasLat && hasLng) {
            console.log(`✅ WILL SHOW ON MAP (lat: ${site.latitude}, lng: ${site.longitude})`);
        } else {
            console.log(`❌ WON'T SHOW - Missing: ${!hasLat ? 'latitude' : ''} ${!hasLng ? 'longitude' : ''}`);
        }
        console.log('\n');
    });

    db.close();
});
