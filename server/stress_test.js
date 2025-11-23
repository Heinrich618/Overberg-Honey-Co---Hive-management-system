const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'honey.db');
const db = new sqlite3.Database(dbPath);

console.log('=== STRESS TEST: Edge Cases & Breaking Points ===\n');

const stressTests = [];

// Test 1: Extremely long text inputs
stressTests.push({
    name: 'Long Text Handling',
    test: async () => {
        const longText = 'A'.repeat(10000);
        return new Promise((resolve) => {
            db.run(
                "INSERT INTO records (farmId, siteId, activeHives, notes, timestamp, capturedBy) VALUES (?, ?, ?, ?, ?, ?)",
                [1, 1, 10, longText, new Date().toISOString(), 'Test'],
                (err) => {
                    if (err) {
                        resolve(`✅ PASS: Long text rejected (${err.message.substring(0, 50)}...)`);
                    } else {
                        db.run("DELETE FROM records WHERE notes LIKE 'AAAA%'", () => {
                            resolve(`⚠️  WARNING: Accepted 10,000 char text (should limit to 500)`);
                        });
                    }
                }
            );
        });
    }
});

// Test 2: Negative numbers
stressTests.push({
    name: 'Negative Number Validation',
    test: async () => {
        return new Promise((resolve) => {
            db.run(
                "INSERT INTO records (farmId, siteId, activeHives, supersHarvested, timestamp, capturedBy) VALUES (?, ?, ?, ?, ?, ?)",
                [1, 1, -10, -5, new Date().toISOString(), 'Test'],
                (err) => {
                    if (err) {
                        resolve(`✅ PASS: Negative numbers rejected`);
                    } else {
                        db.run("DELETE FROM records WHERE activeHives < 0", () => {
                            resolve(`⚠️  WARNING: Negative numbers accepted (should validate in UI)`);
                        });
                    }
                }
            );
        });
    }
});

// Test 3: SQL Injection attempt
stressTests.push({
    name: 'SQL Injection Protection',
    test: async () => {
        const maliciousInput = "'; DROP TABLE records; --";
        return new Promise((resolve) => {
            db.run(
                "INSERT INTO records (farmId, siteId, activeHives, notes, timestamp, capturedBy) VALUES (?, ?, ?, ?, ?, ?)",
                [1, 1, 10, maliciousInput, new Date().toISOString(), 'Test'],
                (err) => {
                    if (err) {
                        resolve(`⚠️  FAIL: SQL injection caused error: ${err.message}`);
                    } else {
                        // Check if records table still exists
                        db.get("SELECT COUNT(*) as count FROM records", (err2, row) => {
                            db.run("DELETE FROM records WHERE notes LIKE '%DROP TABLE%'", () => {
                                if (err2) {
                                    resolve(`❌ CRITICAL: SQL injection succeeded!`);
                                } else {
                                    resolve(`✅ PASS: SQL injection blocked (parameterized queries working)`);
                                }
                            });
                        });
                    }
                }
            );
        });
    }
});

// Test 4: Concurrent writes
stressTests.push({
    name: 'Concurrent Write Handling',
    test: async () => {
        return new Promise((resolve) => {
            let completed = 0;
            let errors = 0;
            const total = 10;

            for (let i = 0; i < total; i++) {
                db.run(
                    "INSERT INTO records (farmId, siteId, activeHives, timestamp, capturedBy) VALUES (?, ?, ?, ?, ?)",
                    [1, 1, 10 + i, new Date().toISOString(), `Concurrent${i}`],
                    (err) => {
                        if (err) errors++;
                        completed++;
                        if (completed === total) {
                            db.run("DELETE FROM records WHERE capturedBy LIKE 'Concurrent%'", () => {
                                if (errors > 0) {
                                    resolve(`⚠️  WARNING: ${errors}/${total} concurrent writes failed`);
                                } else {
                                    resolve(`✅ PASS: All ${total} concurrent writes succeeded`);
                                }
                            });
                        }
                    }
                );
            }
        });
    }
});

// Test 5: Missing required fields
stressTests.push({
    name: 'Required Field Validation',
    test: async () => {
        return new Promise((resolve) => {
            db.run(
                "INSERT INTO records (farmId) VALUES (?)",
                [1],
                (err) => {
                    if (err) {
                        resolve(`✅ PASS: Missing required fields rejected`);
                    } else {
                        db.run("DELETE FROM records WHERE siteId IS NULL", () => {
                            resolve(`⚠️  WARNING: Incomplete records accepted (should validate)`);
                        });
                    }
                }
            );
        });
    }
});

// Test 6: Future timestamps
stressTests.push({
    name: 'Future Timestamp Handling',
    test: async () => {
        const futureDate = new Date();
        futureDate.setFullYear(futureDate.getFullYear() + 10);
        return new Promise((resolve) => {
            db.run(
                "INSERT INTO records (farmId, siteId, activeHives, timestamp, capturedBy) VALUES (?, ?, ?, ?, ?)",
                [1, 1, 10, futureDate.toISOString(), 'Test'],
                (err) => {
                    if (err) {
                        resolve(`✅ PASS: Future timestamps rejected`);
                    } else {
                        db.run("DELETE FROM records WHERE timestamp > datetime('now', '+1 year')", () => {
                            resolve(`⚠️  WARNING: Future timestamps accepted (should validate in UI)`);
                        });
                    }
                }
            );
        });
    }
});

// Run stress tests sequentially
async function runStressTests() {
    console.log('Running stress tests...\n');

    for (let i = 0; i < stressTests.length; i++) {
        const test = stressTests[i];
        console.log(`[${i + 1}/${stressTests.length}] ${test.name}`);
        try {
            const result = await test.test();
            console.log(result);
        } catch (error) {
            console.log(`❌ ERROR: ${error.message}`);
        }
        console.log('');
    }

    console.log('=== STRESS TEST COMPLETE ===');
    db.close();
}

runStressTests();
