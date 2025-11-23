const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'honey.db');
const db = new sqlite3.Database(dbPath);

console.log('=== Adding Default Coordinates to Sites ===\n');

// Default center point (Overberg region, South Africa)
const DEFAULT_LAT = -34.4;
const DEFAULT_LNG = 19.8;

// Add small random offset to spread sites out
function getRandomOffset() {
    return (Math.random() - 0.5) * 0.1; // ±0.05 degrees (~5km)
}

db.all("SELECT id, siteNumber, farmId, latitude, longitude FROM sites", [], (err, sites) => {
    if (err) {
        console.error('Error fetching sites:', err);
        db.close();
        return;
    }

    const sitesWithoutCoords = sites.filter(s => !s.latitude || !s.longitude);

    console.log(`Total sites: ${sites.length}`);
    console.log(`Sites without coordinates: ${sitesWithoutCoords.length}\n`);

    if (sitesWithoutCoords.length === 0) {
        console.log('✅ All sites have coordinates!');
        db.close();
        return;
    }

    console.log('Adding default coordinates...\n');

    let updated = 0;
    sitesWithoutCoords.forEach((site, index) => {
        const lat = DEFAULT_LAT + getRandomOffset();
        const lng = DEFAULT_LNG + getRandomOffset();

        db.run(
            "UPDATE sites SET latitude = ?, longitude = ? WHERE id = ?",
            [lat, lng, site.id],
            (err) => {
                if (err) {
                    console.error(`❌ Error updating site ${site.id}:`, err);
                } else {
                    updated++;
                    console.log(`✅ Site ${site.siteNumber} (Farm ${site.farmId}): ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
                }

                if (index === sitesWithoutCoords.length - 1) {
                    console.log(`\n✅ Updated ${updated}/${sitesWithoutCoords.length} sites`);
                    db.close();
                }
            }
        );
    });
});
