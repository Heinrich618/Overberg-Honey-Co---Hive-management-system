const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'honey.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('Error opening database', err);
    } else {
        console.log('Connected to SQLite database');
        initDb();
    }
});

function initDb() {
    db.serialize(() => {
        // Users
        db.run(`CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE,
            password TEXT,
            name TEXT,
            role TEXT
        )`);

        // Areas
        db.run(`CREATE TABLE IF NOT EXISTS areas (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT
        )`);

        // Farms
        db.run(`CREATE TABLE IF NOT EXISTS farms (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT,
            areaId INTEGER,
            farmerName TEXT,
            contact TEXT,
            specialInstructions TEXT,
            maxHives INTEGER,
            FOREIGN KEY(areaId) REFERENCES areas(id)
        )`);

        // Sites
        db.run(`CREATE TABLE IF NOT EXISTS sites (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            farmId INTEGER,
            siteNumber INTEGER,
            maxHives INTEGER,
            latitude REAL,
            longitude REAL,
            FOREIGN KEY(farmId) REFERENCES farms(id)
        )`, () => {
            // Migration: Ensure maxHives exists (for existing databases)
            db.run("ALTER TABLE sites ADD COLUMN maxHives INTEGER", (err) => {
                if (!err) console.log("Migrated: Added maxHives to sites table");
            });
            // Migration: Ensure latitude exists
            db.run("ALTER TABLE sites ADD COLUMN latitude REAL", (err) => {
                if (!err) console.log("Migrated: Added latitude to sites table");
            });
            // Migration: Ensure longitude exists
            db.run("ALTER TABLE sites ADD COLUMN longitude REAL", (err) => {
                if (!err) console.log("Migrated: Added longitude to sites table");
            });
        });

        // Records
        db.run(`CREATE TABLE IF NOT EXISTS records (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            siteId INTEGER, 
            farmId INTEGER,
            areaId INTEGER,
            timestamp TEXT,
            activeHives INTEGER,
            supers INTEGER,
            hivesWithoutSuper INTEGER,
            supersHarvested INTEGER,
            catchingBoxes INTEGER,
            openStands INTEGER,
            availablePollination INTEGER,
            pallet INTEGER,
            metalStand INTEGER,
            metalStandLong INTEGER,
            other INTEGER,
            comments TEXT,
            imageUrl TEXT,
            synced INTEGER DEFAULT 1,
            capturedBy TEXT,
            FOREIGN KEY(siteId) REFERENCES sites(id),
            FOREIGN KEY(farmId) REFERENCES farms(id),
            FOREIGN KEY(areaId) REFERENCES areas(id)
        )`, () => {
            // Migration: Ensure capturedBy exists
            db.run("ALTER TABLE records ADD COLUMN capturedBy TEXT", (err) => {
                if (!err) console.log("Migrated: Added capturedBy to records table");
            });
        });

        // Seed Admin
        db.get("SELECT * FROM users WHERE username = ?", ['admin'], (err, row) => {
            if (!row) {
                db.run("INSERT INTO users (username, password, name, role) VALUES (?, ?, ?, ?)",
                    ['admin', 'password123', 'Admin User', 'admin']);
                console.log("Seeded admin user");
            }
        });
    });
}

module.exports = db;
