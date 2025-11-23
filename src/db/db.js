import { openDB } from 'idb';
import { DB_NAME, DB_VERSION, STORES, ROLES } from './schema';

export const initDB = async () => {
    const db = await openDB(DB_NAME, DB_VERSION, {
        upgrade(db) {
            // Users Store
            if (!db.objectStoreNames.contains(STORES.USERS)) {
                const store = db.createObjectStore(STORES.USERS, { keyPath: 'id', autoIncrement: true });
                store.createIndex('username', 'username', { unique: true });
            }

            // Areas Store
            if (!db.objectStoreNames.contains(STORES.AREAS)) {
                db.createObjectStore(STORES.AREAS, { keyPath: 'id', autoIncrement: true });
            }

            // Farms Store
            if (!db.objectStoreNames.contains(STORES.FARMS)) {
                const store = db.createObjectStore(STORES.FARMS, { keyPath: 'id', autoIncrement: true });
                store.createIndex('areaId', 'areaId', { unique: false });
            }

            // Sites Store
            if (!db.objectStoreNames.contains(STORES.SITES)) {
                const store = db.createObjectStore(STORES.SITES, { keyPath: 'id', autoIncrement: true });
                store.createIndex('farmId', 'farmId', { unique: false });
            }

            // Records Store
            if (!db.objectStoreNames.contains(STORES.RECORDS)) {
                const store = db.createObjectStore(STORES.RECORDS, { keyPath: 'id', autoIncrement: true });
                store.createIndex('date', 'date', { unique: false });
                store.createIndex('synced', 'synced', { unique: false });
            }
        },
    });

    // Seed default admin if not exists
    const admin = await db.getFromIndex(STORES.USERS, 'username', 'admin');
    if (!admin) {
        await db.add(STORES.USERS, {
            username: 'admin',
            password: 'password123', // In a real app, hash this!
            role: ROLES.ADMIN,
            name: 'Administrator'
        });
        console.log('Seeded default admin user');
    }

    return db;
};

export const dbPromise = initDB();
