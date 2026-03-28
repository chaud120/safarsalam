#!/usr/bin/env node

/**
 * Admin Setup Script
 * Utilitaire pour aider à la configuration du système d'administration
 * 
 * Usage: node admin-setup.js
 */

const bcrypt = require('bcrypt');
const readline = require('readline');

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

const question = (prompt) => new Promise(resolve => rl.question(prompt, resolve));

async function main() {
  console.log('\n╔════════════════════════════════════════════════╗');
  console.log('║   SafarSalam - Admin Setup Script              ║');
  console.log('╚════════════════════════════════════════════════╝\n');

  console.log('Ce script aide à créer et gérer les administrateurs.\n');

  const choices = [
    '1. Générer un hash de mot de passe',
    '2. Afficher les instructions SQL',
    '3. Quitter'
  ];

  console.log('Options:');
  choices.forEach(c => console.log(c));

  const choice = await question('\nChoisir une option (1-3): ');

  switch (choice.trim()) {
    case '1':
      await hashPassword();
      break;
    case '2':
      showSQLInstructions();
      break;
    case '3':
      console.log('\nAu revoir!\n');
      rl.close();
      process.exit(0);
      break;
    default:
      console.log('\nOption invalide. Veuillez réessayer.\n');
      rl.close();
      await main();
  }
}

async function hashPassword() {
  const password = await question('\nEntrer le mot de passe à hasher: ');
  
  try {
    const hash = await bcrypt.hash(password, 10);
    console.log('\n✅ Hash généré avec succès:\n');
    console.log(hash);
    console.log('\nCopiez ce hash et utilisez-le dans votre requête SQL.\n');
    
    await showContinue();
  } catch (err) {
    console.error('\n❌ Erreur:', err.message, '\n');
    await showContinue();
  }
}

function showSQLInstructions() {
  console.log('\n╔════════════════════════════════════════════════╗');
  console.log('║   Instructions SQL pour ajouter un admin       ║');
  console.log('╚════════════════════════════════════════════════╝\n');

  const sql = `
-- Remplacez les valeurs entre guillemets

INSERT INTO administrateur 
  (id, nom, email, mot_de_passe, role, permissions, statut) 
VALUES 
  (
    UUID(),
    'Nom Administrateur',
    'admin@example.com',
    'REMPLACER_PAR_LE_HASH_DE_MOT_DE_PASSE',
    'super_admin',
    JSON_OBJECT(
      'gerer_utilisateurs', true,
      'gerer_trajets', true,
      'gerer_evaluations', true,
      'gerer_signalements', true,
      'gerer_admins', true,
      'voir_statistiques', true
    ),
    'actif'
  );
  `;

  console.log(sql);
  
  console.log('\nÉtapes:');
  console.log('1. Générez un hash du mot de passe (option 1)');
  console.log('2. Remplacez "REMPLACER_PAR_LE_HASH_DE_MOT_DE_PASSE" par le hash');
  console.log('3. Exécutez la requête dans votre base de données (phpMyAdmin ou MySQL CLI)');
  console.log('4. Vérifiez que le compte a été créé: SELECT * FROM administrateur;\n');

  showContinue();
}

async function showContinue() {
  await question('Appuyez sur Entrée pour continuer...');
  rl.close();
}

// Lancer le script
main().catch(console.error);
