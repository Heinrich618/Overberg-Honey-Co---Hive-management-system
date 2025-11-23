const http = require('http');

function makeRequest(method, path, body = null) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 3000,
            path: path,
            method: method,
            headers: {
                'Content-Type': 'application/json',
            },
        };

        const req = http.request(options, (res) => {
            let data = '';
            res.on('data', (chunk) => {
                data += chunk;
            });
            res.on('end', () => {
                resolve({ statusCode: res.statusCode, data: data });
            });
        });

        req.on('error', (e) => {
            reject(e);
        });

        if (body) {
            req.write(JSON.stringify(body));
        }
        req.end();
    });
}

async function testDeleteArea() {
    console.log('=== Testing Delete Area Endpoint ===\n');

    try {
        // 1. Get all areas to find "Test Area Browser"
        console.log('1. Fetching areas...');
        const getRes = await makeRequest('GET', '/api/areas');
        const areas = JSON.parse(getRes.data);

        const testArea = areas.find(a => a.name === 'Test Area Browser');

        if (!testArea) {
            console.log('Test Area Browser not found. It might have been deleted or not created.');
            return;
        }

        console.log(`Found area: ${testArea.name} (ID: ${testArea.id})`);

        // 2. Delete the area
        console.log('\n2. Deleting area...');
        const deleteRes = await makeRequest('DELETE', `/api/areas/${testArea.id}`);

        console.log('Delete Status:', deleteRes.statusCode);
        console.log('Delete Response:', deleteRes.data);

        if (deleteRes.statusCode === 200) {
            console.log('\n✅ Area deleted successfully!');
        } else {
            console.log('\n❌ Failed to delete area.');
        }

    } catch (err) {
        console.error('Error:', err.message);
    }
}

testDeleteArea();
