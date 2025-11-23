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

async function testDelete() {
    console.log('=== Testing DELETE Endpoint ===\n');

    try {
        // 1. Create a dummy site
        console.log('1. Creating dummy site...');
        const createRes = await makeRequest('POST', '/api/sites', {
            farmId: 1,
            siteNumber: 9999,
            maxHives: 10
        });

        console.log('Create Status:', createRes.statusCode);
        console.log('Create Response:', createRes.data);

        const site = JSON.parse(createRes.data);
        if (!site.id) {
            console.error('Failed to create site, cannot test delete.');
            return;
        }

        const siteId = site.id;
        console.log(`\nCreated site with ID: ${siteId}`);

        // 2. Delete the site
        console.log('\n2. Deleting site...');
        const deleteRes = await makeRequest('DELETE', `/api/sites/${siteId}`);

        console.log('Delete Status:', deleteRes.statusCode);
        console.log('Delete Response:', deleteRes.data);

        if (deleteRes.statusCode === 200) {
            console.log('\n✅ DELETE endpoint is working!');
        } else {
            console.log('\n❌ DELETE endpoint failed.');
        }

    } catch (err) {
        console.error('Error:', err.message);
    }
}

testDelete();
