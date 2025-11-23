const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'honey.db');
const db = new sqlite3.Database(dbPath);

console.log('Adding capturedBy and timestamp columns to records table...\n');

// Add capturedBy column
db.run("ALTER TABLE records ADD COLUMN capturedBy TEXT", (err) => {
    if (err && err.message.includes('duplicate column')) {
        console.log('✓ capturedBy column already exists');
    } else if (err) {
        console.error('Error adding capturedBy:', err.message);
    } else {
        console.log('✓ Added capturedBy column');
    }
});

// Add timestamp column
db.run("ALTER TABLE records ADD COLUMN timestamp TEXT", (err) => {
    if (err && err.message.includes('duplicate column')) {
        console.log('✓ timestamp column already exists');
    } else if (err) {
        console.error('Error adding timestamp:', err.message);
    } else {
        console.log('✓ Added timestamp column');
    }

    // After adding columns, update existing records
    setTimeout(() => {
        db.all("SELECT id FROM records WHERE capturedBy IS NULL OR timestamp IS NULL", [], (err, rows) => {
            if (err) {
                console.error('Error querying records:', err.message);
                db.close();
                return;
            }

            if (rows.length === 0) {
                console.log('\n✓ All records already have capturedBy and timestamp');
                db.close();
                return;
            }

            console.log(`\nUpdating ${rows.length} records with default values...`);

            rows.forEach((row, idx) => {
                const defaultTimestamp = new Date(Date.now() - (rows.length - idx) * 86400000).toISOString(); // Spread over past days
                db.run(
                    "UPDATE records SET capturedBy = ?, timestamp = ? WHERE id = ?",
                    ['Admin', defaultTimestamp, row.id],
                    (err) => {
                        if (err) console.error(`Error updating record ${row.id}:`, err.message);
                        else console.log(`✓ Updated record ${row.id}`);

                        if (idx === rows.length - 1) {
                            console.log('\n✅ Migration complete!');
                            db.close();
                        }
                    }
                );
            });
        });
    }, 500);
});
