const jwt = require('jsonwebtoken');

// Test token verification with different secrets
const token = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiJiYThiNjIzZS0yYTM5LTExZjEtODBlZS0wYTAwMjcwMDAwMGIiLCJub20iOiJBZG1pbkNvdm9pIiwicm9sZSI6ImFkbWluIiwiaWF0IjoxNzc0NjU2NDQwLCJleHAiOjE3NzUyNjEyNDB9.2Zp-VcvF6y6whwBHHeaJpmQ0HQ3dpm4ngkk3LQ1LkmE";

const secrets = [
  'CLE_TEST_123',
  'ton_secret_ici',
  process.env.JWT_SECRET,
  'maSuperCleSecrete2024AdminCovoi',
  ''
];

console.log('🔐 Testing token verification with different secrets:\n');

secrets.forEach((secret, index) => {
  try {
    const decoded = jwt.verify(token, secret);
    console.log(`✅ Secret #${index+1} WORKED: "${secret}"`);
    console.log(`   Decoded:`, decoded);
  } catch (err) {
    console.log(`❌ Secret #${index+1} FAILED: "${secret}"`);
  }
});

console.log('\n📝 Environment JWT_SECRET:', process.env.JWT_SECRET || '(not set)');
