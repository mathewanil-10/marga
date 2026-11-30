/**
 * Comprehensive Automated Test Suite for MARGA Express + Mongoose CRUD API
 * Exercise 8: MongoDB + Express.js Full Stack Integration
 */

const http = require('http');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config({ path: path.join(__dirname, '.env') });

const { app } = require('./server');

const PORT = 5099; // Dedicated test port to avoid collision

let server;
let createdRouteId = null;

function request(method, path, body = null) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;
    const options = {
      hostname: '127.0.0.1',
      port: PORT,
      path,
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
      },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => {
        data += chunk;
      });
      res.on('end', () => {
        let parsed = null;
        try {
          parsed = JSON.parse(data);
        } catch {
          parsed = data;
        }
        resolve({ status: res.statusCode, data: parsed, headers: res.headers });
      });
    });

    req.on('error', (err) => reject(err));
    if (payload) req.write(payload);
    req.end();
  });
}

async function runTests() {
  console.log('======================================================================');
  console.log('  MARGA EXERCISE 8: MONGODB + EXPRESS.JS FULL STACK CRUD TEST SUITE');
  console.log('======================================================================\n');

  // Start test server
  server = app.listen(PORT, () => {
    console.log(`[Test Server] Listening on http://127.0.0.1:${PORT}`);
  });

  // Wait briefly for Mongoose connection
  await new Promise((resolve) => setTimeout(resolve, 2000));

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  -> PASS: ${message}`);
      passed++;
    } else {
      console.error(`  -> FAIL: ${message}`);
      failed++;
    }
  }

  try {
    // TEST 1: Health Check Endpoint
    console.log('[TEST 1] Root & Health Check Endpoints:');
    const healthRes = await request('GET', '/api/health');
    assert(healthRes.status === 200, `Health check returned HTTP ${healthRes.status}`);
    assert(healthRes.data.status === 'healthy', `Server reports status 'healthy'`);
    assert(healthRes.data.database.connected === true, `MongoDB Atlas connection verified (Connected: true, DB: ${healthRes.data.database.name})`);

    // TEST 2: Seed Baseline Routes
    console.log('\n[TEST 2] Seed Baseline Bengaluru Routes:');
    const seedRes = await request('POST', '/api/routes/seed?force=true');
    assert(seedRes.status === 201 || seedRes.status === 200, `Seed endpoint returned HTTP ${seedRes.status}`);
    assert(Array.isArray(seedRes.data.routes) || seedRes.data.count > 0, `Baseline routes successfully seeded/verified`);

    // TEST 3: GET /api/routes (Read All)
    console.log('\n[TEST 3] GET /api/routes (Retrieve All Routes):');
    const getAllRes = await request('GET', '/api/routes');
    assert(getAllRes.status === 200, `GET /api/routes returned HTTP 200`);
    assert(Array.isArray(getAllRes.data) && getAllRes.data.length >= 6, `Retrieved ${getAllRes.data.length} saved route records`);
    assert(Boolean(getAllRes.data[0].id || getAllRes.data[0]._id), `Records include normalized identifier (id/_id)`);

    // TEST 4: Filtering by Mode
    console.log('\n[TEST 4] Query Filtering - By Mode (?mode=metro):');
    const filterModeRes = await request('GET', '/api/routes?mode=metro');
    assert(filterModeRes.status === 200, `Filter by mode returned HTTP 200`);
    const allMetro = filterModeRes.data.every((r) => r.mode === 'metro');
    assert(allMetro && filterModeRes.data.length > 0, `All returned records have mode='metro' (${filterModeRes.data.length} found)`);

    // TEST 5: Filtering by Origin
    console.log('\n[TEST 5] Query Filtering - By Origin (?origin=Indiranagar):');
    const filterOriginRes = await request('GET', '/api/routes?origin=Indiranagar');
    assert(filterOriginRes.status === 200, `Filter by origin returned HTTP 200`);
    const indiranagarFound = filterOriginRes.data.some((r) => r.origin.includes('Indiranagar'));
    assert(indiranagarFound, `Found route starting from Indiranagar`);

    // TEST 6: Global Search (?q=Electronic)
    console.log('\n[TEST 6] Global Search Query (?q=Electronic):');
    const searchRes = await request('GET', '/api/routes?q=Electronic');
    assert(searchRes.status === 200, `Global search returned HTTP 200`);
    assert(searchRes.data.length > 0, `Search query matches expected route(s)`);

    // TEST 7: POST /api/routes (Create Route)
    console.log('\n[TEST 7] POST /api/routes (Create New Route):');
    const newRoutePayload = {
      origin: 'Christ University, Hosur Road',
      destination: 'Kempegowda Bus Station, Majestic',
      mode: 'bus',
      cost: 25,
      duration: 35,
      trafficLevel: 'medium',
      distance: 8.5,
    };
    const createRes = await request('POST', '/api/routes', newRoutePayload);
    assert(createRes.status === 201, `POST /api/routes returned HTTP 201 Created`);
    assert(createRes.data.origin === newRoutePayload.origin, `Saved origin matches payload`);
    assert(createRes.data.destination === newRoutePayload.destination, `Saved destination matches payload`);
    assert(createRes.data.cost === 25, `Saved cost matches 25`);
    createdRouteId = createRes.data.id || createRes.data._id;
    assert(Boolean(createdRouteId), `Assigned MongoDB ObjectId: ${createdRouteId}`);

    // TEST 8: GET /api/routes/:id (Read Single)
    console.log(`\n[TEST 8] GET /api/routes/:id (Retrieve Created Route):`);
    const getSingleRes = await request('GET', `/api/routes/${createdRouteId}`);
    assert(getSingleRes.status === 200, `GET /api/routes/${createdRouteId} returned HTTP 200`);
    assert(getSingleRes.data.origin === newRoutePayload.origin, `Fetched record matches created route`);

    // TEST 9: PUT /api/routes/:id (Update Route)
    console.log(`\n[TEST 9] PUT /api/routes/:id (Update Route Parameters):`);
    const updatePayload = {
      cost: 30,
      duration: 38,
      trafficLevel: 'high',
    };
    const updateRes = await request('PUT', `/api/routes/${createdRouteId}`, updatePayload);
    assert(updateRes.status === 200, `PUT /api/routes/${createdRouteId} returned HTTP 200`);
    assert(updateRes.data.cost === 30, `Updated cost is now ₹30`);
    assert(updateRes.data.duration === 38, `Updated duration is now 38 minutes`);
    assert(updateRes.data.trafficLevel === 'high', `Updated traffic level is now 'high'`);

    // TEST 10: DELETE /api/routes/:id (Delete Route)
    console.log(`\n[TEST 10] DELETE /api/routes/:id (Remove Route):`);
    const deleteRes = await request('DELETE', `/api/routes/${createdRouteId}`);
    assert(deleteRes.status === 200, `DELETE /api/routes/${createdRouteId} returned HTTP 200`);
    assert(deleteRes.data.success === true, `Delete response confirms success: true`);

    // Verify deletion with subsequent GET
    const verifyDeleteRes = await request('GET', `/api/routes/${createdRouteId}`);
    assert(verifyDeleteRes.status === 404, `Subsequent GET returns HTTP 404 Not Found`);

    // TEST 11: Validation - Invalid ObjectId Format
    console.log('\n[TEST 11] Error Handling - Invalid ObjectId Format:');
    const badIdRes = await request('GET', '/api/routes/invalid-mongo-id-xyz');
    assert(badIdRes.status === 400, `Invalid ID rejected with HTTP 400 Bad Request`);
    assert(badIdRes.data.message.includes('Invalid route ID format'), `Clear error message returned`);

    // TEST 12: Validation - Missing Required Fields
    console.log('\n[TEST 12] Error Handling - Missing Required Fields:');
    const badPostRes = await request('POST', '/api/routes', { origin: 'Incomplete' });
    assert(badPostRes.status === 400, `Incomplete POST rejected with HTTP 400 Bad Request`);
    assert(badPostRes.data.message.includes('Missing required field'), `Lists missing fields properly`);

    // TEST 13: Validation - Invalid Enum Value
    console.log('\n[TEST 13] Error Handling - Invalid Mode Enum:');
    const badModeRes = await request('POST', '/api/routes', {
      origin: 'Indiranagar',
      destination: 'MG Road',
      mode: 'helicopter',
      cost: 500,
      duration: 5,
    });
    assert(badModeRes.status === 400, `Unsupported mode rejected with HTTP 400 Bad Request`);

    console.log('\n======================================================================');
    console.log(`  TEST RESULTS: ${passed} PASSED / ${failed} FAILED`);
    console.log('======================================================================\n');
  } catch (err) {
    console.error('Fatal test runner error:', err);
  } finally {
    if (server) {
      server.close();
    }
    await mongoose.disconnect();
    process.exit(failed > 0 ? 1 : 0);
  }
}

runTests();
