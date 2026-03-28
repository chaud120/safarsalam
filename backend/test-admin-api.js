const http = require('http');

// Configuration
const BASE_URL = 'http://localhost:5000';

// Utility function to make HTTP requests
function makeRequest(method, path, data = null, token = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, BASE_URL);
    const options = {
      hostname: url.hostname,
      port: url.port || 5000,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json'
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', chunk => body += chunk);
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: body ? JSON.parse(body) : null
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            headers: res.headers,
            body: body
          });
        }
      });
    });

    req.on('error', reject);
    if (data) req.write(JSON.stringify(data));
    req.end();
  });
}

// Test suite
async function runTests() {
  console.log('\n🚀 DÉMARRAGE DES TESTS ADMIN API\n');
  console.log('=' .repeat(60));

  let token = null;

  // Test 1: Login avec admin
  try {
    console.log('\n1️⃣  TEST: Login avec ADMIN');
    console.log('-'.repeat(60));

    const loginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'admin@covoi.com',
      password: 'admin123'
    });

    console.log(`Status: ${loginRes.status}`);
    console.log('Response:', JSON.stringify(loginRes.body, null, 2));

    if (loginRes.status === 200 && loginRes.body.token) {
      token = loginRes.body.token;
      console.log('✅ Login succeed! Token obtained.');
    } else {
      console.log('❌ Login failed');
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  }

  // Test 2: Access admin dashboard (without token)
  try {
    console.log('\n2️⃣  TEST: Access /api/admin/dashboard (SANS TOKEN)');
    console.log('-'.repeat(60));

    const dashboardRes = await makeRequest('GET', '/api/admin/dashboard', null, null);
    console.log(`Status: ${dashboardRes.status}`);
    console.log('Response:', JSON.stringify(dashboardRes.body, null, 2));

    if (dashboardRes.status === 401) {
      console.log('✅ Correctly blocked (401 Unauthorised)');
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  }

  // Test 3: Access admin dashboard (WITH token)
  if (token) {
    try {
      console.log('\n3️⃣  TEST: Access /api/admin/dashboard (AVEC TOKEN)');
      console.log('-'.repeat(60));

      const dashboardRes = await makeRequest('GET', `/api/admin/dashboard`, null, token);
      console.log(`Status: ${dashboardRes.status}`);
      console.log('Response:', JSON.stringify(dashboardRes.body, null, 2).substring(0, 500));

      if (dashboardRes.status === 200) {
        console.log('✅ Admin dashboard accessible with token');
      } else if (dashboardRes.status === 403) {
        console.log('⚠️  User is not an admin (403)');
      }
    } catch (error) {
      console.error('❌ Error:', error.message);
    }
  }

  // Test 4: Get users list
  if (token) {
    try {
      console.log('\n4️⃣  TEST: GET /api/admin/users');
      console.log('-'.repeat(60));

      const usersRes = await makeRequest('GET', `/api/admin/users`, null, token);
      console.log(`Status: ${usersRes.status}`);
      console.log('Response:', JSON.stringify(usersRes.body, null, 2).substring(0, 500));
    } catch (error) {
      console.error('❌ Error:', error.message);
    }
  }

  // Test 5: Get trips list
  if (token) {
    try {
      console.log('\n5️⃣  TEST: GET /api/admin/trips');
      console.log('-'.repeat(60));

      const tripsRes = await makeRequest('GET', `/api/admin/trips`, null, token);
      console.log(`Status: ${tripsRes.status}`);
      console.log('Response:', JSON.stringify(tripsRes.body, null, 2).substring(0, 500));
    } catch (error) {
      console.error('❌ Error:', error.message);
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('✅ Tests terminés\n');
}

runTests().catch(console.error);
