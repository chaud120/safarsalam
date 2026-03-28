const mysql = require('mysql2/promise');

async function checkDatabase() {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'covoiturage'
    });

    console.log('✅ Connected to database\n');

    // Check if utilisateur table exists and has data
    const [users] = await connection.execute('SELECT id, email, nom, role, verifie FROM utilisateur LIMIT 10');
    
    console.log('📋 Utilisateurs trouvés:');
    console.table(users);

    // Check adminMiddleware
    console.log('\n🔐 Checking admin users (role = "admin"):');
    const [admins] = await connection.execute('SELECT id, email, nom, role FROM utilisateur WHERE role = "admin"');
    console.table(admins);

    if (users.length === 0) {
      console.log('\n⚠️  No users in database. Need to create at least one admin user.');
    }

    await connection.end();
  } catch (error) {
    console.error('❌ Database error:', error.message);
  }
}

checkDatabase();
