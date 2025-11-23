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

async function testAddArea() {
    console.log('=== Testing Add Area Endpoint ===\n');

    try {
        const areaName = 'Test Area ' + Date.now();
        console.log(`Adding area: ${areaName}`);

        const res = await makeRequest('POST', '/api/areas', {
            name: areaName
        });

        console.log('Status:', res.statusCode);
        console.log('Response:', res.data);

        if (res.statusCode === 200) {
            console.log('\n✅ Area added successfully!');
        } else {
            console.log('\n❌ Failed to add area.');
        }

    } catch (err) {
        console.error('Error:', err.message);
    }
}

testAddArea();
