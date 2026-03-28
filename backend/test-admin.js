#!/usr/bin/env node

/**
 * Script de test pour vérifier les endpoints admin
 * Usage: node test-admin.js
 */

const http = require('http');

const BASE_URL = 'http://localhost:5000';

// Simuler fetch pour Node.js (si fetch n'est pas disponible)
const makeRequest = (method, path, body = null, token = null) => {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE_URL + path);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname + url.search,
      method: method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            body: data ? JSON.parse(data) : null,
            headers: res.headers
          });
        } catch (e) {
          resolve({
            status: res.statusCode,
            body: data,
            headers: res.headers
          });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
};

async function runTests() {
  console.log('\n🚀 Démarrage des tests Admin API\n');
  console.log('=' .repeat(60));

  try {
    // Test 1: Login avec un utilisateur normal
    console.log('\n1️⃣  TEST: Login utilisateur NORMAL (Hassan Chaud)');
    console.log('-'.repeat(60));
    
    const loginRes = await makeRequest('POST', '/api/auth/login', {
      email: 'chaudhassab@gmail.com',
      password: 'test123' // À adapter selon votre DB
    });

    console.log(`Status: ${loginRes.status}`);
    console.log(`Response:`, JSON.stringify(loginRes.body, null, 2));

    if (loginRes.status !== 200) {
      console.log('❌ Login failed. Trying with empty password...');
    } else {
      const userToken = loginRes.body?.token;
      const userRole = loginRes.body?.user?.role;
      console.log(`✅ Login successful`);
      console.log(`   Role: ${userRole}`);
      console.log(`   Token: ${userToken?.substring(0, 20)}...`);

      // Test 2: Essayer d'accéder aux routes admin avec un user normal
      console.log('\n2️⃣  TEST: User normal accède à /api/admin/users');
      console.log('-'.repeat(60));
      
      const adminRes = await makeRequest('GET', '/api/admin/users', null, userToken);
      console.log(`Status: ${adminRes.status}`);
      console.log(`Response:`, JSON.stringify(adminRes.body, null, 2));
      
      if (adminRes.status === 403) {
        console.log('✅ Accès refusé comme prévu (user normal ne peut pas accéder aux routes admin)');
      } else if (adminRes.status === 401) {
        console.log('⚠️ Token invalide');
      } else {
        console.log('❌ Devrait retourner 403 ou 401');
      }
    }

    // Test 3: Vérifier la structure de la DB
    console.log('\n3️⃣  TEST: Vérifier les colonnes de la table utilisateur');
    console.log('-'.repeat(60));
    console.log('Vérifiez manuellement avec:');
    console.log('DESCRIBE utilisateur;');

    console.log('\n✅ Tests terminés');
    console.log('=' .repeat(60));
    process.exit(0);

  } catch (error) {
    console.error('❌ Erreur:', error.message);
    process.exit(1);
  }
}

runTests();
