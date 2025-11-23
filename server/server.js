const express = require('express');
const cors = require('cors');
const db = require('./database');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// --- Users ---
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    db.get('SELECT * FROM users WHERE username = ?', [username], async (err, user) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!user) return res.status(401).json({ error: 'Invalid credentials' });

        // Check if password is hashed (bcrypt hashes start with $2a$ or $2b$)
        const isHashed = user.password.startsWith('$2a$') || user.password.startsWith('$2b$');

        if (isHashed) {
            const match = await bcrypt.compare(password, user.password);
            if (match) {
                res.json({ user: { id: user.id, name: user.name, username: user.username, role: user.role } });
            } else {
                res.status(401).json({ error: 'Invalid credentials' });
            }
        } else {
            // Legacy plain text check
            if (user.password === password) {
                // Lazy migration: Hash the password and update DB
                const hashedPassword = await bcrypt.hash(password, 10);
                db.run('UPDATE users SET password = ? WHERE id = ?', [hashedPassword, user.id]);
                res.json({ user: { id: user.id, name: user.name, username: user.username, role: user.role } });
            } else {
                res.status(401).json({ error: 'Invalid credentials' });
            }
        }
    });
});

app.get('/api/users', (req, res) => {
    db.all('SELECT id, name, username, role, password FROM users', [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/users', async (req, res) => {
    const { name, username, password, role } = req.body;

    try {
        const hashedPassword = await bcrypt.hash(password, 10);
        db.run('INSERT INTO users (name, username, password, role) VALUES (?, ?, ?, ?)',
            [name, username, hashedPassword, role],
            function (err) {
                if (err) return res.status(500).json({ error: err.message });
                res.json({ id: this.lastID });
            }
        );
    } catch (error) {
        res.status(500).json({ error: 'Error creating user' });
    }
});

app.delete('/api/users/:id', (req, res) => {
    const { id } = req.params;
    db.run("DELETE FROM users WHERE id = ?", [id], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Deleted', changes: this.changes });
    });
});

// --- Areas ---
app.get('/api/areas', (req, res) => {
    db.all("SELECT * FROM areas", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/areas', (req, res) => {
    const { name } = req.body;
    db.run("INSERT INTO areas (name) VALUES (?)", [name], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, name });
    });
});

app.delete('/api/areas/:id', (req, res) => {
    const { id } = req.params;
    db.run("DELETE FROM areas WHERE id = ?", [id], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Deleted', changes: this.changes });
    });
});

// --- Farms ---
app.get('/api/farms', (req, res) => {
    const { areaId } = req.query;
    let query = "SELECT * FROM farms";
    let params = [];
    if (areaId) {
        query += " WHERE areaId = ?";
        params.push(areaId);
    }
    db.all(query, params, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/farms', (req, res) => {
    const { name, areaId, farmerName, contact, specialInstructions, maxHives } = req.body;
    db.run(`INSERT INTO farms (name, areaId, farmerName, contact, specialInstructions, maxHives) 
            VALUES (?, ?, ?, ?, ?, ?)`,
        [name, areaId, farmerName, contact, specialInstructions, maxHives],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id: this.lastID, ...req.body });
        }
    );
});

app.put('/api/farms/:id', (req, res) => {
    const { id } = req.params;
    const { name, areaId, farmerName, contact, specialInstructions, maxHives } = req.body;
    db.run(
        "UPDATE farms SET name = ?, areaId = ?, farmerName = ?, contact = ?, specialInstructions = ?, maxHives = ? WHERE id = ?",
        [name, areaId, farmerName, contact, specialInstructions, maxHives, id],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ id, ...req.body });
        }
    );
});

app.delete('/api/farms/:id', (req, res) => {
    const { id } = req.params;
    db.run("DELETE FROM farms WHERE id = ?", [id], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Deleted', changes: this.changes });
    });
});

// --- Sites ---
app.get('/api/sites', (req, res) => {
    const { farmId } = req.query;
    let query = "SELECT * FROM sites";
    let params = [];
    if (farmId) {
        query += " WHERE farmId = ? ORDER BY siteNumber ASC";
        params.push(farmId);
    } else {
        query += " ORDER BY farmId, siteNumber ASC";
    }
    db.all(query, params, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

app.post('/api/sites', (req, res) => {
    const { farmId, siteNumber, maxHives, latitude, longitude } = req.body;
    console.log('POST /api/sites - Request body:', req.body);
    db.run("INSERT INTO sites (farmId, siteNumber, maxHives, latitude, longitude) VALUES (?, ?, ?, ?, ?)",
        [farmId, siteNumber, maxHives, latitude, longitude],
        function (err) {
            if (err) {
                console.error('Error inserting site:', err);
                return res.status(500).json({ error: err.message });
            }
            console.log('Site added successfully:', this.lastID);
            res.json({ id: this.lastID, farmId, siteNumber, maxHives, latitude, longitude });
        }
    );
});

app.delete('/api/sites/:id', (req, res) => {
    const { id } = req.params;
    db.run("DELETE FROM sites WHERE id = ?", [id], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Deleted', changes: this.changes });
    });
});

// Clear records by farm
app.delete('/api/records/farm/:farmId', (req, res) => {
    const { farmId } = req.params;
    db.run("DELETE FROM records WHERE farmId = ?", [farmId], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Records cleared for farm', deleted: this.changes });
    });
});

// Clear all records
app.delete('/api/records/all', (req, res) => {
    db.run("DELETE FROM records", [], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'All records cleared', deleted: this.changes });
    });
});

// --- Records ---
app.get('/api/records', (req, res) => {
    db.all("SELECT * FROM records ORDER BY timestamp DESC", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Configure Multer for file uploads
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, uploadDir);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({ storage: storage });

// Serve uploaded files statically
app.use('/uploads', express.static(uploadDir));

app.post('/api/records', upload.single('photo'), (req, res) => {
    const r = req.body;
    const imageUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const sql = `INSERT INTO records (
        siteId, farmId, areaId, timestamp, activeHives, supers, hivesWithoutSuper, 
        supersHarvested, catchingBoxes, openStands, availablePollination, 
        pallet, metalStand, metalStandLong, other, comments, imageUrl
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    const params = [
        r.siteId, r.farmId, r.areaId, r.timestamp || new Date().toISOString(),
        r.activeHives, r.supers, r.hivesWithoutSuper, r.supersHarvested,
        r.catchingBoxes, r.openStands, r.availablePollination,
        r.pallet, r.metalStand, r.metalStandLong, r.other, r.comments, imageUrl
    ];

    db.run(sql, params, function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ id: this.lastID, ...r, imageUrl });
    });
});

app.delete('/api/records/:id', (req, res) => {
    const { id } = req.params;
    db.run("DELETE FROM records WHERE id = ?", [id], function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: 'Deleted', changes: this.changes });
    });
});

app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on port ${PORT}`);
});
