const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');

async function createAdminUser() {
  try {
    const connection = await mysql.createConnection({
      host: 'localhost',
      user: 'root',
      password: '',
      database: 'covoiturage'
    });

    console.log('✅ Connected to database\n');

    // Hash a password for the admin user
    const plainPassword = 'admin123';
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    console.log(`🔒 Creating admin user:`);
    console.log(`   Email: admin@covoi.com`);
    console.log(`   Password: ${plainPassword}`);

    // Insert admin user
    const [result] = await connection.execute(
      `INSERT INTO utilisateur 
       (id, email, nom, prenom, mot_de_passe, telephone, avatar, role, verifie, super_conducteur, date_naissance, date_inscription, genre, suspendu, opt_out_email, opt_out_phone) 
       VALUES (UUID(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), ?, ?, ?, ?)`,
      [
        'admin@covoi.com',           // email
        'AdminCovoi',               // nom
        'Admin',                    // prenom
        hashedPassword,             // mot_de_passe (hashed)
        '+212612345678',            // telephone
        null,                       // avatar
        'admin',                    // role ← THIS IS KEY!
        1,                          // verifie = 1 (verified)
        0,                          // super_conducteur = 0 (not a super conductor)
        '2000-01-01 00:00:00',      // date_naissance
        'homme',                    // genre
        0,                          // suspendu = 0 (not suspended)
        0,                          // opt_out_email
        0                           // opt_out_phone
      ]
    );

    console.log('\n✅ Admin user created successfully!');

    // Verify the user was created
    const [users] = await connection.execute(
      'SELECT id, email, nom, role, verifie, suspendu FROM utilisateur WHERE email = ?',
      ['admin@covoi.com']
    );

    console.log('\n📋 Verification - Admin user in database:');
    console.table(users);

    await connection.end();
  } catch (error) {
    if (error.message.includes('Duplicate entry')) {
      console.log('⚠️  Admin user already exists.');
    } else {
      console.error('❌ Error:', error.message);
    }
  }
}

createAdminUser();
