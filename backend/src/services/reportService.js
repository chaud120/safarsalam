const db = require('../db'); // Ton fichier de base de données à la racine de src
const crypto = require('crypto');

const createReport = async (data) => {
  const { 
    trajet_id, 
    de_utilisateur_id, 
    a_utilisateur_id, 
    type, 
    raison, 
    description 
  } = data;

  // Utilisation de la méthode native que tu préfères
  const reportId = crypto.randomUUID();
  
  const sql = `
    INSERT INTO signalement 
    (id, trajet_id, de_utilisateur_id, a_utilisateur_id, type, raison, description, statut, date_creation) 
    VALUES (?, ?, ?, ?, ?, ?, ?, 'en_attente', NOW())
  `;

  const values = [
    reportId,
    trajet_id || null,
    de_utilisateur_id,
    a_utilisateur_id || null,
    type, // 'trajet', 'conducteur', ou 'passager'
    raison,
    description || null
  ];

  // Utilisation de .promise().execute() comme dans ton tripService
  const [result] = await db.promise().execute(sql, values);

  return { id: reportId, ...result };
};

module.exports = { 
  createReport 
};