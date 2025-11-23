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

async function stressTest() {
    console.log('=== STARTING COMPREHENSIVE STRESS TEST ===\n');
    let areaId, farmId, siteId, userId, recordId;

    try {
        // 1. Add Area
        console.log('1. Adding Area...');
        const areaRes = await makeRequest('POST', '/api/areas', { name: 'Stress Test Area' });
        if (areaRes.statusCode !== 200) throw new Error('Failed to add area');
        areaId = JSON.parse(areaRes.data).id;
        console.log(`✅ Area added (ID: ${areaId})`);

        // 2. Add Farm
        console.log('\n2. Adding Farm...');
        const farmRes = await makeRequest('POST', '/api/farms', {
            name: 'Stress Test Farm',
            areaId: areaId,
            farmerName: 'Test Farmer',
            contact: '1234567890',
            maxHives: 100
        });
        if (farmRes.statusCode !== 200) throw new Error('Failed to add farm');
        farmId = JSON.parse(farmRes.data).id;
        console.log(`✅ Farm added (ID: ${farmId})`);

        // 3. Add Site (with coords)
        console.log('\n3. Adding Site...');
        const siteRes = await makeRequest('POST', '/api/sites', {
            farmId: farmId,
            siteNumber: 9999,
            maxHives: 50,
            latitude: -34.5,
            longitude: 20.0
        });
        if (siteRes.statusCode !== 200) throw new Error('Failed to add site');
        siteId = JSON.parse(siteRes.data).id;
        console.log(`✅ Site added (ID: ${siteId})`);

        // 4. Add Employee
        console.log('\n4. Adding Employee...');
        const userRes = await makeRequest('POST', '/api/users', {
            username: 'stresstestuser',
            password: 'password123',
            name: 'Stress Test User',
            role: 'employee'
        });
        if (userRes.statusCode !== 200) throw new Error('Failed to add user');
        userId = JSON.parse(userRes.data).id;
        console.log(`✅ Employee added (ID: ${userId})`);

        // 5. Add Record
        console.log('\n5. Adding Record...');
        const recordRes = await makeRequest('POST', '/api/records', {
            siteId: siteId,
            farmId: farmId,
            areaId: areaId,
            activeHives: 40,
            openStands: 10,
            capturedBy: 'Stress Test User'
        });
        if (recordRes.statusCode !== 200) throw new Error('Failed to add record');
        recordId = JSON.parse(recordRes.data).id;
        console.log(`✅ Record added (ID: ${recordId})`);

        // --- DELETION PHASE ---

        // 6. Delete Record
        console.log('\n6. Deleting Record...');
        const delRecordRes = await makeRequest('DELETE', `/api/records/${recordId}`);
        if (delRecordRes.statusCode !== 200) throw new Error('Failed to delete record');
        console.log('✅ Record deleted');

        // 7. Delete Employee
        console.log('\n7. Deleting Employee...');
        const delUserRes = await makeRequest('DELETE', `/api/users/${userId}`);
        if (delUserRes.statusCode !== 200) throw new Error('Failed to delete user');
        console.log('✅ Employee deleted');

        // 8. Delete Site
        console.log('\n8. Deleting Site...');
        const delSiteRes = await makeRequest('DELETE', `/api/sites/${siteId}`);
        if (delSiteRes.statusCode !== 200) throw new Error('Failed to delete site');
        console.log('✅ Site deleted');

        // 9. Delete Farm
        console.log('\n9. Deleting Farm...');
        const delFarmRes = await makeRequest('DELETE', `/api/farms/${farmId}`);
        if (delFarmRes.statusCode !== 200) throw new Error('Failed to delete farm');
        console.log('✅ Farm deleted');

        // 10. Delete Area
        console.log('\n10. Deleting Area...');
        const delAreaRes = await makeRequest('DELETE', `/api/areas/${areaId}`);
        if (delAreaRes.statusCode !== 200) throw new Error('Failed to delete area');
        console.log('✅ Area deleted');

        console.log('\n=== STRESS TEST COMPLETED SUCCESSFULLY ===');

    } catch (err) {
        console.error('\n❌ STRESS TEST FAILED:', err.message);
        // Attempt cleanup if failed
        if (recordId) makeRequest('DELETE', `/api/records/${recordId}`);
        if (userId) makeRequest('DELETE', `/api/users/${userId}`);
        if (siteId) makeRequest('DELETE', `/api/sites/${siteId}`);
        if (farmId) makeRequest('DELETE', `/api/farms/${farmId}`);
        if (areaId) makeRequest('DELETE', `/api/areas/${areaId}`);
    }
}

stressTest();
