// IndexedDB wrapper for offline storage
const DB_NAME = 'HoneyManagementDB';
const DB_VERSION = 1;
const STORES = {
    RECORDS: 'records',
    AREAS: 'areas',
    FARMS: 'farms',
    SITES: 'sites'
};

class OfflineStorage {
    constructor() {
        this.db = null;
    }

    async init() {
        return new Promise((resolve, reject) => {
            const request = indexedDB.open(DB_NAME, DB_VERSION);

            request.onerror = () => reject(request.error);
            request.onsuccess = () => {
                this.db = request.result;
                resolve();
            };

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // Records store
                if (!db.objectStoreNames.contains(STORES.RECORDS)) {
                    const recordStore = db.createObjectStore(STORES.RECORDS, { keyPath: 'id', autoIncrement: true });
                    recordStore.createIndex('synced', 'synced', { unique: false });
                    recordStore.createIndex('timestamp', 'timestamp', { unique: false });
                }

                // Areas store
                if (!db.objectStoreNames.contains(STORES.AREAS)) {
                    db.createObjectStore(STORES.AREAS, { keyPath: 'id' });
                }

                // Farms store
                if (!db.objectStoreNames.contains(STORES.FARMS)) {
                    db.createObjectStore(STORES.FARMS, { keyPath: 'id' });
                }

                // Sites store
                if (!db.objectStoreNames.contains(STORES.SITES)) {
                    db.createObjectStore(STORES.SITES, { keyPath: 'id' });
                }
            };
        });
    }

    // Generic methods
    async add(storeName, data) {
        const tx = this.db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        return new Promise((resolve, reject) => {
            const request = store.add(data);
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async getAll(storeName) {
        const tx = this.db.transaction(storeName, 'readonly');
        const store = tx.objectStore(storeName);
        return new Promise((resolve, reject) => {
            const request = store.getAll();
            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    async clear(storeName) {
        const tx = this.db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        return new Promise((resolve, reject) => {
            const request = store.clear();
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    async delete(storeName, key) {
        const tx = this.db.transaction(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        return new Promise((resolve, reject) => {
            const request = store.delete(key);
            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    // Record-specific methods
    async addPendingRecord(record) {
        const recordWithMeta = {
            ...record,
            synced: false,
            localTimestamp: new Date().toISOString()
        };
        return this.add(STORES.RECORDS, recordWithMeta);
    }

    async getPendingRecords() {
        const allRecords = await this.getAll(STORES.RECORDS);
        return allRecords.filter(r => !r.synced);
    }

    async markRecordSynced(id) {
        const tx = this.db.transaction(STORES.RECORDS, 'readwrite');
        const store = tx.objectStore(STORES.RECORDS);
        return new Promise((resolve, reject) => {
            const getRequest = store.get(id);
            getRequest.onsuccess = () => {
                const record = getRequest.result;
                if (record) {
                    record.synced = true;
                    const updateRequest = store.put(record);
                    updateRequest.onsuccess = () => resolve();
                    updateRequest.onerror = () => reject(updateRequest.error);
                } else {
                    resolve();
                }
            };
            getRequest.onerror = () => reject(getRequest.error);
        });
    }

    // Cache methods for reference data
    async cacheAreas(areas) {
        await this.clear(STORES.AREAS);
        for (const area of areas) {
            await this.add(STORES.AREAS, area);
        }
    }

    async cacheFarms(farms) {
        await this.clear(STORES.FARMS);
        for (const farm of farms) {
            await this.add(STORES.FARMS, farm);
        }
    }

    async cacheSites(sites) {
        await this.clear(STORES.SITES);
        for (const site of sites) {
            await this.add(STORES.SITES, site);
        }
    }

    async getCachedAreas() {
        return this.getAll(STORES.AREAS);
    }

    async getCachedFarms(areaId) {
        const allFarms = await this.getAll(STORES.FARMS);
        return areaId ? allFarms.filter(f => f.areaId === Number(areaId)) : allFarms;
    }

    async getCachedSites(farmId) {
        const allSites = await this.getAll(STORES.SITES);
        return farmId ? allSites.filter(s => s.farmId === Number(farmId)) : allSites;
    }
}

// Create singleton instance
const offlineStorage = new OfflineStorage();

export default offlineStorage;
