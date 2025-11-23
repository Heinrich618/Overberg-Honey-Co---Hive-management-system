import offlineStorage from './offlineStorage';

// API Configuration
const getApiUrl = () => {
    const hostname = window.location.hostname;
    return `http://${hostname}:3000/api`;
};

// Online/Offline detection
let isOnline = navigator.onLine;
window.addEventListener('online', () => {
    isOnline = true;
    syncPendingRecords();
});
window.addEventListener('offline', () => {
    isOnline = false;
});

// Initialize offline storage
offlineStorage.init().catch(console.error);

// Sync pending records when online
async function syncPendingRecords() {
    if (!isOnline) return;

    try {
        const pending = await offlineStorage.getPendingRecords();
        for (const record of pending) {
            try {
                const { id, synced, localTimestamp, ...recordData } = record;
                await fetchJson('/records', {
                    method: 'POST',
                    body: JSON.stringify(recordData)
                });
                await offlineStorage.markRecordSynced(id);
            } catch (err) {
                console.error('Failed to sync record:', err);
            }
        }
    } catch (err) {
        console.error('Sync error:', err);
    }
}

export const getOnlineStatus = () => isOnline;
export const getPendingCount = async () => {
    const pending = await offlineStorage.getPendingRecords();
    return pending.length;
};
export const manualSync = syncPendingRecords;

const fetchJson = async (endpoint, options = {}) => {
    // Check for Demo Mode
    // Check for Demo Mode - DISABLED to ensure real data usage
    /*
    if (localStorage.getItem('demoMode') === 'true') {
        console.log(`[DEMO MODE] Mocking request to ${endpoint}`);
        await new Promise(resolve => setTimeout(resolve, 500)); // Fake latency

        // Mock Responses
        if (endpoint === '/areas') return [
            { id: 1, name: 'Demo Area 1' },
            { id: 2, name: 'Demo Area 2' }
        ];
        if (endpoint.startsWith('/farms')) return [
            { id: 1, name: 'Demo Farm A', areaId: 1, maxHives: 100 },
            { id: 2, name: 'Demo Farm B', areaId: 2, maxHives: 50 }
        ];
        if (endpoint.startsWith('/sites')) return [
            { id: 1, farmId: 1, siteNumber: 1, maxHives: 20 },
            { id: 2, farmId: 1, siteNumber: 2, maxHives: 20 }
        ];
        if (endpoint === '/records') return [
            { id: 1, farmId: 1, siteId: 1, activeHives: 15, openStands: 5, timestamp: new Date().toISOString() }
        ];
        if (endpoint === '/users') return [
            { id: 1, username: 'demo', name: 'Demo Admin', role: 'admin' }
        ];

        // Default success for writes
        if (options.method === 'POST' || options.method === 'PUT' || options.method === 'DELETE') {
            return { success: true, id: Date.now() };
        }

        return [];
    }
    */

    const url = `${getApiUrl()}${endpoint}`;
    const res = await fetch(url, {
        headers: { 'Content-Type': 'application/json' },
        ...options
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'API Error');
    }
    return res.json();
};

// User Services
export const userService = {
    async login(username, password) {
        const response = await fetchJson('/login', {
            method: 'POST',
            body: JSON.stringify({ username, password })
        });
        return response.user;
    },

    async createUser(user) {
        return fetchJson('/users', {
            method: 'POST',
            body: JSON.stringify(user)
        });
    },

    async getAllUsers() {
        return fetchJson('/users');
    },

    async deleteUser(id) {
        return fetchJson(`/users/${id}`, {
            method: 'DELETE'
        });
    }
};

// Data Services
export const dataService = {
    // Areas
    async getAreas() {
        try {
            const areas = await fetchJson('/areas');
            await offlineStorage.cacheAreas(areas);
            return areas;
        } catch (err) {
            if (!isOnline) {
                return offlineStorage.getCachedAreas();
            }
            throw err;
        }
    },

    async addArea(area) {
        return fetchJson('/areas', {
            method: 'POST',
            body: JSON.stringify(area)
        });
    },

    async deleteArea(id) {
        return fetchJson(`/areas/${id}`, {
            method: 'DELETE'
        });
    },

    // Farms
    async getFarms(areaId) {
        try {
            const query = areaId ? `?areaId=${areaId}` : '';
            const farms = await fetchJson(`/farms${query}`);
            await offlineStorage.cacheFarms(farms);
            return farms;
        } catch (err) {
            if (!isOnline) {
                return offlineStorage.getCachedFarms(areaId);
            }
            throw err;
        }
    },

    async addFarm(farm) {
        return fetchJson('/farms', {
            method: 'POST',
            body: JSON.stringify(farm)
        });
    },

    async updateFarm(id, farm) {
        return fetchJson(`/farms/${id}`, {
            method: 'PUT',
            body: JSON.stringify(farm)
        });
    },

    async deleteFarm(id) {
        return fetchJson(`/farms/${id}`, {
            method: 'DELETE'
        });
    },

    // Sites
    async getSites(farmId) {
        try {
            const query = farmId ? `?farmId=${farmId}` : '';
            const sites = await fetchJson(`/sites${query}`);
            await offlineStorage.cacheSites(sites);
            return sites;
        } catch (err) {
            if (!isOnline) {
                return offlineStorage.getCachedSites(farmId);
            }
            throw err;
        }
    },

    async addSite(site) {
        return fetchJson('/sites', {
            method: 'POST',
            body: JSON.stringify(site)
        });
    },

    async deleteSite(id) {
        return fetchJson(`/sites/${id}`, {
            method: 'DELETE'
        });
    },

    // Records
    async getRecords() {
        return fetchJson('/records');
    },

    async addRecord(record) {
        // Get current user from localStorage
        const userStr = localStorage.getItem('honey_user');
        const user = userStr ? JSON.parse(userStr) : null;
        const capturedBy = user ? user.name || user.username : 'Unknown';
        const timestamp = new Date().toISOString();

        // Check if record is FormData (for file uploads)
        if (record instanceof FormData) {
            record.append('timestamp', timestamp);
            record.append('capturedBy', capturedBy);

            if (!isOnline) {
                // Convert FormData to object for offline storage
                const recordObj = {};
                for (const [key, value] of record.entries()) {
                    if (key !== 'photo') { // Skip photo for now in offline mode
                        recordObj[key] = value;
                    }
                }
                await offlineStorage.addPendingRecord(recordObj);
                return { id: Date.now(), offline: true };
            }

            const url = `${getApiUrl()}/records`;
            const res = await fetch(url, {
                method: 'POST',
                body: record,
                // Do NOT set Content-Type header, browser sets it with boundary
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                throw new Error(err.error || 'API Error');
            }
            return res.json();
        }

        const recordWithMeta = {
            ...record,
            timestamp,
            capturedBy
        };

        if (!isOnline) {
            await offlineStorage.addPendingRecord(recordWithMeta);
            return { id: Date.now(), offline: true };
        }

        return fetchJson('/records', {
            method: 'POST',
            body: JSON.stringify(recordWithMeta)
        });
    },

    async deleteRecord(id) {
        return fetchJson(`/records/${id}`, {
            method: 'DELETE'
        });
    },

    async clearRecordsByFarm(farmId) {
        return fetchJson(`/records/farm/${farmId}`, {
            method: 'DELETE'
        });
    },

    async clearAllRecords() {
        return fetchJson('/records/all', {
            method: 'DELETE'
        });
    },

    async getUsers() {
        return userService.getAllUsers();
    },

    async exportDatabase() {
        const [areas, farms, sites, records] = await Promise.all([
            this.getAreas(),
            this.getFarms(),
            this.getSites(),
            this.getRecords()
        ]);

        return {
            timestamp: new Date().toISOString(),
            areas,
            farms,
            sites,
            records
        };
    }
};
