const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'honey.db');
const db = new sqlite3.Database(dbPath);

console.log('=== Checking Latest Sites ===\n');

db.all("SELECT id, farmId, siteNumber, maxHives, latitude, longitude FROM sites ORDER BY id DESC LIMIT 5", [], (err, sites) => {
    if (err) {
        console.error('Error:', err);
        db.close();
        return;
    }

    console.log('Last 5 sites created:\n');
    sites.forEach(site => {
        console.log(`Site ID: ${site.id}`);
        console.log(`  Farm ID: ${site.farmId}`);
        console.log(`  Site Number: ${site.siteNumber}`);
        console.log(`  Max Hives: ${site.maxHives}`);
        console.log(`  Latitude: ${site.latitude || 'NOT SET'}`);
        console.log(`  Longitude: ${site.longitude || 'NOT SET'}`);
        console.log(`  Status: ${site.latitude && site.longitude ? '✅ Will show on map' : '❌ Missing coordinates - won\'t show on map'}`);
        console.log('');
    });

    db.close();
});
