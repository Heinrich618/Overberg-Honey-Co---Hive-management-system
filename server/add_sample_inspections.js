const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'honey.db');
const db = new sqlite3.Database(dbPath);

console.log('Adding sample inspection records...\n');

// Generate 15 sample records spread over the last 30 days
const sampleRecords = [];
const now = Date.now();
const dayMs = 86400000; // milliseconds in a day

for (let i = 0; i < 15; i++) {
    const daysAgo = Math.floor(i * 2); // Spread over 30 days
    const timestamp = new Date(now - (daysAgo * dayMs)).toISOString();

    sampleRecords.push({
        farmId: (i % 2) + 1, // Alternate between farm 1 and 2
        siteId: (i % 3) + 1, // Rotate through sites 1, 2, 3
        activeHives: 40 + Math.floor(Math.random() * 20),
        openStands: Math.floor(Math.random() * 10),
        supersHarvested: Math.floor(Math.random() * 15),
        catchingBoxes: Math.floor(Math.random() * 5),
        availablePollination: Math.floor(Math.random() * 20),
        timestamp: timestamp,
        capturedBy: i % 3 === 0 ? 'Admin' : i % 3 === 1 ? 'John Smith' : 'Jane Doe'
    });
}

let completed = 0;
sampleRecords.forEach((record, index) => {
    const sql = `INSERT INTO records (farmId, siteId, activeHives, openStands, supersHarvested, catchingBoxes, availablePollination, timestamp, capturedBy, areaId) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    db.run(sql, [
        record.farmId,
        record.siteId,
        record.activeHives,
        record.openStands,
        record.supersHarvested,
        record.catchingBoxes,
        record.availablePollination,
        record.timestamp,
        record.capturedBy,
        record.farmId // Use farmId as areaId for simplicity
    ], (err) => {
        if (err) {
            console.error(`Error adding record ${index + 1}:`, err.message);
        } else {
            console.log(`✓ Added record ${index + 1}: ${record.capturedBy} - ${record.supersHarvested} supers on ${record.timestamp.split('T')[0]}`);
        }

        completed++;
        if (completed === sampleRecords.length) {
            console.log('\n✅ All sample records added successfully!');
            console.log('Refresh the Dashboard to see the "View All" button in action.');
            db.close();
        }
    });
});
