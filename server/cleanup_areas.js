const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.join(__dirname, 'honey.db');
const db = new sqlite3.Database(dbPath);

console.log('=== Cleaning Up Test Areas ===\n');

const idsToDelete = [8, 9];

idsToDelete.forEach(id => {
    db.run("DELETE FROM areas WHERE id = ?", [id], function (err) {
        if (err) {
            console.error(`Error deleting area ${id}:`, err);
        } else {
            console.log(`Deleted area ${id} (Changes: ${this.changes})`);
        }
    });
});

// Wait a bit for async ops
setTimeout(() => {
    db.close();
}, 1000);
