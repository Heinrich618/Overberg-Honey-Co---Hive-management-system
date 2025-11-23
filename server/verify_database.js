const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'honey.db');
const db = new sqlite3.Database(dbPath);

console.log('=== COMPREHENSIVE DATABASE VERIFICATION ===\n');

const tests = [];

// Test 1: Check all tables exist
tests.push({
    name: 'Table Structure',
    query: "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name",
    validate: (rows) => {
        const tables = rows.map(r => r.name);
        const required = ['areas', 'farms', 'sites', 'records', 'users'];
        const missing = required.filter(t => !tables.includes(t));
        if (missing.length > 0) {
            return `❌ FAIL: Missing tables: ${missing.join(', ')}`;
        }
        return `✅ PASS: All required tables exist (${tables.join(', ')})`;
    }
});

// Test 2: Check sites table has coordinates
tests.push({
    name: 'Sites Coordinates',
    query: "PRAGMA table_info(sites)",
    validate: (rows) => {
        const columns = rows.map(r => r.name);
        const hasLat = columns.includes('latitude');
        const hasLng = columns.includes('longitude');
        if (!hasLat || !hasLng) {
            return `❌ FAIL: Missing coordinate columns (lat: ${hasLat}, lng: ${hasLng})`;
        }
        return `✅ PASS: Sites table has latitude and longitude columns`;
    }
});

// Test 3: Check records table has all required columns
tests.push({
    name: 'Records Table Schema',
    query: "PRAGMA table_info(records)",
    validate: (rows) => {
        const columns = rows.map(r => r.name);
        const required = ['timestamp', 'capturedBy', 'notes', 'activeHives', 'supersHarvested'];
        const missing = required.filter(c => !columns.includes(c));
        if (missing.length > 0) {
            return `❌ FAIL: Missing columns in records: ${missing.join(', ')}`;
        }
        return `✅ PASS: Records table has all required columns (${columns.length} total)`;
    }
});

// Test 4: Check data integrity - orphaned records
tests.push({
    name: 'Data Integrity - Orphaned Records',
    query: `SELECT COUNT(*) as count FROM records 
            WHERE farmId NOT IN (SELECT id FROM farms)
            OR siteId NOT IN (SELECT id FROM sites)`,
    validate: (rows) => {
        const count = rows[0].count;
        if (count > 0) {
            return `⚠️  WARNING: ${count} orphaned records found (referencing deleted farms/sites)`;
        }
        return `✅ PASS: No orphaned records`;
    }
});

// Test 5: Check for NULL critical data
tests.push({
    name: 'NULL Critical Data',
    query: `SELECT 
                (SELECT COUNT(*) FROM farms WHERE name IS NULL OR areaId IS NULL) as farms,
                (SELECT COUNT(*) FROM sites WHERE farmId IS NULL OR siteNumber IS NULL) as sites,
                (SELECT COUNT(*) FROM records WHERE farmId IS NULL OR timestamp IS NULL) as records`,
    validate: (rows) => {
        const { farms, sites, records } = rows[0];
        if (farms > 0 || sites > 0 || records > 0) {
            return `❌ FAIL: NULL critical data found (farms: ${farms}, sites: ${sites}, records: ${records})`;
        }
        return `✅ PASS: No NULL values in critical fields`;
    }
});

// Test 6: Check for duplicate site numbers per farm
tests.push({
    name: 'Duplicate Site Numbers',
    query: `SELECT farmId, siteNumber, COUNT(*) as count 
            FROM sites 
            GROUP BY farmId, siteNumber 
            HAVING count > 1`,
    validate: (rows) => {
        if (rows.length > 0) {
            return `⚠️  WARNING: ${rows.length} duplicate site numbers found`;
        }
        return `✅ PASS: No duplicate site numbers per farm`;
    }
});

// Test 7: Check capacity violations
tests.push({
    name: 'Capacity Violations',
    query: `SELECT s.id, s.siteNumber, s.maxHives, r.activeHives, f.name as farmName
            FROM sites s
            JOIN farms f ON s.farmId = f.id
            LEFT JOIN (
                SELECT siteId, activeHives, 
                       ROW_NUMBER() OVER (PARTITION BY siteId ORDER BY timestamp DESC) as rn
                FROM records
            ) r ON s.id = r.siteId AND r.rn = 1
            WHERE r.activeHives > s.maxHives`,
    validate: (rows) => {
        if (rows.length > 0) {
            return `⚠️  WARNING: ${rows.length} sites over capacity`;
        }
        return `✅ PASS: No capacity violations`;
    }
});

// Test 8: Check for records with invalid timestamps
tests.push({
    name: 'Invalid Timestamps',
    query: `SELECT COUNT(*) as count FROM records 
            WHERE timestamp IS NOT NULL 
            AND (timestamp < '2020-01-01' OR timestamp > datetime('now', '+1 day'))`,
    validate: (rows) => {
        const count = rows[0].count;
        if (count > 0) {
            return `⚠️  WARNING: ${count} records with suspicious timestamps`;
        }
        return `✅ PASS: All timestamps are reasonable`;
    }
});

// Test 9: Check user accounts
tests.push({
    name: 'User Accounts',
    query: `SELECT role, COUNT(*) as count FROM users GROUP BY role`,
    validate: (rows) => {
        const hasAdmin = rows.some(r => r.role === 'admin');
        if (!hasAdmin) {
            return `❌ FAIL: No admin user found!`;
        }
        const summary = rows.map(r => `${r.role}: ${r.count}`).join(', ');
        return `✅ PASS: User accounts exist (${summary})`;
    }
});

// Test 10: Check data volume
tests.push({
    name: 'Data Volume',
    query: `SELECT 
                (SELECT COUNT(*) FROM areas) as areas,
                (SELECT COUNT(*) FROM farms) as farms,
                (SELECT COUNT(*) FROM sites) as sites,
                (SELECT COUNT(*) FROM records) as records`,
    validate: (rows) => {
        const { areas, farms, sites, records } = rows[0];
        return `📊 INFO: Data volume - Areas: ${areas}, Farms: ${farms}, Sites: ${sites}, Records: ${records}`;
    }
});

// Run all tests
let currentTest = 0;
function runNextTest() {
    if (currentTest >= tests.length) {
        console.log('\n=== VERIFICATION COMPLETE ===');
        db.close();
        return;
    }

    const test = tests[currentTest];
    console.log(`\n[${currentTest + 1}/${tests.length}] Testing: ${test.name}`);

    db.all(test.query, [], (err, rows) => {
        if (err) {
            console.log(`❌ ERROR: ${err.message}`);
        } else {
            console.log(test.validate(rows));
        }
        currentTest++;
        runNextTest();
    });
}

runNextTest();
