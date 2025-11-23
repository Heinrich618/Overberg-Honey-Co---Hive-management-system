const db = require('./database');

db.get("SELECT password FROM users WHERE username = 'admin'", [], (err, row) => {
    if (err) {
        console.error(err);
        return;
    }
    if (row) {
        const isHashed = row.password.startsWith('$2a$') || row.password.startsWith('$2b$');
        console.log(`Admin password: ${row.password}`);
        console.log(`Is Hashed: ${isHashed}`);
    } else {
        console.log('Admin user not found');
    }
});
