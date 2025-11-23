const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'honey.db');
const db = new sqlite3.Database(dbPath);

// Generate sample records across different months and seasons
const sampleRecords = [
    // Spring 2024 (Sep-Nov)
    { farmId: 1, siteId: 1, activeHives: 45, openStands: 5, supersHarvested: 12, timestamp: '2024-09-15T10:00:00Z', capturedBy: 'Demo User' },
    { farmId: 1, siteId: 2, activeHives: 38, openStands: 2, supersHarvested: 8, timestamp: '2024-10-10T10:00:00Z', capturedBy: 'Demo User' },
    { farmId: 2, siteId: 3, activeHives: 52, openStands: 8, supersHarvested: 15, timestamp: '2024-11-05T10:00:00Z', capturedBy: 'Demo User' },

    // Summer 2024/2025 (Dec-Feb)
    { farmId: 1, siteId: 1, activeHives: 48, openStands: 2, supersHarvested: 25, timestamp: '2024-12-12T10:00:00Z', capturedBy: 'Demo User' },
    { farmId: 2, siteId: 3, activeHives: 55, openStands: 5, supersHarvested: 30, timestamp: '2025-01-08T10:00:00Z', capturedBy: 'Demo User' },
    { farmId: 1, siteId: 2, activeHives: 40, openStands: 0, supersHarvested: 22, timestamp: '2025-02-14T10:00:00Z', capturedBy: 'Demo User' },

    // Fall 2025 (Mar-May)
    { farmId: 2, siteId: 3, activeHives: 50, openStands: 10, supersHarvested: 18, timestamp: '2025-03-20T10:00:00Z', capturedBy: 'Demo User' },
    { farmId: 1, siteId: 1, activeHives: 42, openStands: 8, supersHarvested: 14, timestamp: '2025-04-15T10:00:00Z', capturedBy: 'Demo User' },
    { farmId: 1, siteId: 2, activeHives: 35, openStands: 5, supersHarvested: 10, timestamp: '2025-05-10T10:00:00Z', capturedBy: 'Demo User' },

    // Winter 2025 (Jun-Aug)
    { farmId: 1, siteId: 1, activeHives: 40, openStands: 10, supersHarvested: 5, timestamp: '2025-06-18T10:00:00Z', capturedBy: 'Demo User' },
    { farmId: 2, siteId: 3, activeHives: 48, openStands: 12, supersHarvested: 3, timestamp: '2025-07-22T10:00:00Z', capturedBy: 'Demo User' },
    { farmId: 1, siteId: 2, activeHives: 38, openStands: 2, supersHarvested: 2, timestamp: '2025-08-15T10:00:00Z', capturedBy: 'Demo User' },
];

console.log('Adding sample records to demonstrate Seasonal Insights...');

let completed = 0;
sampleRecords.forEach((record, index) => {
    const sql = `INSERT INTO records (farmId, siteId, activeHives, openStands, supersHarvested, timestamp, capturedBy) 
                 VALUES (?, ?, ?, ?, ?, ?, ?)`;

    db.run(sql, [
        record.farmId,
        record.siteId,
        record.activeHives,
        record.openStands,
        record.supersHarvested,
        record.timestamp,
        record.capturedBy
    ], (err) => {
        if (err) {
            console.error(`Error adding record ${index + 1}:`, err.message);
        } else {
            console.log(`✓ Added record ${index + 1}: ${record.supersHarvested} supers on ${record.timestamp.split('T')[0]}`);
        }

        completed++;
        if (completed === sampleRecords.length) {
            console.log('\n✅ All sample records added successfully!');
            console.log('You can now view the Seasonal Insights page to see the data visualization.');
            db.close();
        }
    });
});
