const db = require('../db');
const crypto = require('crypto');
const emailService = require('./emailService');

/**
 * Crée un nouveau trajet dans la base de données.
 * Aligné sur la structure de la table 'trajet' du fichier SQL.
 */
const createTrip = async (data) => {
  const { 
    conducteur_id, depart, destination, date_trajet, 
    heure_depart, prix, places, description, preferences 
  } = data;

  const tripId = crypto.randomUUID();
  const sql = `
    INSERT INTO trajet 
    (id, conducteur_id, depart, destination, date_trajet, heure_depart, prix, places, description, preferences, statut) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'active')
  `;

  // On s'assure que les préférences sont stockées en JSON string si c'est un objet
  const preferencesJson = typeof preferences === 'object' ? JSON.stringify(preferences) : preferences;

  const [result] = await db.promise().execute(sql, [
    tripId, conducteur_id, depart, destination, date_trajet, 
    heure_depart, prix, places, description || null, preferencesJson
  ]);

  return { id: tripId, ...result };
};
/**
 * Récupère les prix pratiqués sur un trajet spécifique (indépendamment de la date)
 * pour aider le conducteur à fixer son prix.
 */
const getPriceSuggestions = async (depart, destination) => {
  const sql = `
    SELECT t.id, t.depart, t.destination, t.prix, t.date_trajet, t.heure_depart, 
           u.prenom, u.avatar
    FROM trajet t
    LEFT JOIN utilisateur u ON t.conducteur_id = u.id
    WHERE t.depart = ? 
    AND t.destination = ?
    AND t.statut != 'annule'
    ORDER BY t.date_trajet DESC
    LIMIT 5
  `;

  const [rows] = await db.promise().execute(sql, [depart, destination]);
  return rows;
};

/**
 * Recherche des trajets actifs avec les informations du conducteur.
 */
const searchTrips = async (filters) => {
  const { from, to, date, seats } = filters;

  const sql = `
    SELECT t.*, u.prenom, u.nom, u.avatar
    FROM trajet t
    LEFT JOIN utilisateur u ON t.conducteur_id = u.id
    WHERE t.depart = ? 
    AND t.destination = ? 
    AND t.date_trajet = ? 
    AND t.places >= ?
    AND t.statut = 'active'
    ORDER BY t.heure_depart ASC
  `;

  const [rows] = await db.promise().execute(sql, [from, to, date, parseInt(seats)]);
  
  // Conversion automatique des préférences JSON pour le frontend
  return rows.map(row => ({
    ...row,
    preferences: typeof row.preferences === 'string' ? JSON.parse(row.preferences) : row.preferences
  }));
};

/**
 * Récupère un trajet spécifique par son ID avec les détails du conducteur et le téléphone.
 */
const getTripById = async (id) => {
  const sql = `
    SELECT t.*, u.prenom, u.nom, u.avatar, u.telephone
    FROM trajet t
    LEFT JOIN utilisateur u ON t.conducteur_id = u.id
    WHERE t.id = ?
  `;

  const [rows] = await db.promise().execute(sql, [id]);
  const trip = rows[0];

  if (trip && typeof trip.preferences === 'string') {
    trip.preferences = JSON.parse(trip.preferences);
  }
  
  return trip; 
};

/**
 * Met à jour la position GPS en temps réel.
 * Utilise les noms exacts de ton fichier covoiturage.sql : latitude_actuelle, longitude_actuelle.
 */
const updateTripLocation = async (id, lat, lon) => {
  const sql = `
    UPDATE trajet 
    SET latitude_actuelle = ?, 
        longitude_actuelle = ?, 
        derniere_maj_localisation = NOW(3) 
    WHERE id = ?
  `;
  const [result] = await db.promise().execute(sql, [lat, lon, id]);
  return result;
};

const getTripsByUserId = async (userId) => {
  const sql = "SELECT * FROM trajet WHERE conducteur_id = ? ORDER BY date_trajet DESC";
  const [rows] = await db.promise().execute(sql, [userId]);
  return rows;
};

const getReservationsByUserId = async (userId) => {
  const sql = `
    SELECT r.*, t.depart, t.destination, t.date_trajet, t.heure_depart, t.prix 
    FROM reservation r
    JOIN trajet t ON r.trajet_id = t.id
    WHERE r.passager_id = ?
    ORDER BY t.date_trajet DESC
  `;
  const [rows] = await db.promise().execute(sql, [userId]);
  return rows;
};

const deleteTrip = async (id, reason = "") => {
  const connection = await db.promise().getConnection();
  
  try {
    await connection.beginTransaction();

    // 1. Récupérer les infos du trajet
    const [[trajet]] = await connection.execute(
      `SELECT t.*, u.prenom as conducteur_prenom 
       FROM trajet t
       JOIN utilisateur u ON t.conducteur_id = u.id
       WHERE t.id = ?`,
      [id]
    );

    if (!trajet) {
      await connection.rollback();
      throw new Error('Trajet non trouvé');
    }

    // 2. Récupérer toutes les réservations acceptées avec les infos des passagers
    const [reservations] = await connection.execute(
      `SELECT r.id, r.passager_id, r.nombre_places, r.statut,
              u.email, u.prenom, u.nom,
              p.montant, p.methode
       FROM reservation r
       JOIN utilisateur u ON r.passager_id = u.id
       LEFT JOIN paiement p ON p.reservation_id = r.id
       WHERE r.trajet_id = ? AND r.statut IN ('accepte', 'en_attente')`,
      [id]
    );

    // 3. Mettre à jour le statut du trajet à 'annule'
    await connection.execute(
      `UPDATE trajet SET statut = 'annule' WHERE id = ?`,
      [id]
    );

    // 4. Traiter chaque réservation/paiement
    for (const reservation of reservations) {
      // Marquer la réservation comme annulée
      await connection.execute(
        `UPDATE reservation SET statut = 'annule' WHERE id = ?`,
        [reservation.id]
      );

      // Si c'est une demande acceptée avec un paiement bloqué, rembourser automatiquement
      if (reservation.statut === 'accepte' && reservation.montant) {
        await connection.execute(
          `UPDATE paiement SET statut = 'rembourse' WHERE reservation_id = ?`,
          [reservation.id]
        );
      }
    }

    await connection.commit();

    // 5. 📧 Envoyer les emails personnalisés + notifications (après commit)
    const formatDateFr = (date) => {
      return new Date(date).toLocaleDateString('fr-FR', {
        day: 'numeric', month: 'long', year: 'numeric'
      });
    };

    // Utiliser une nouvelle connexion pour les notifications
    const notificationConnection = await db.promise().getConnection();
    
    for (const reservation of reservations) {
      try {
        const dateFormatee = formatDateFr(trajet.date_trajet);
        
        // Email personnalisé with montant remboursé
        const montantRembourse = reservation.montant || (trajet.prix * reservation.nombre_places);
        
        await emailService.envoyerEmailAnnulationConducteur(
          reservation.email,
          reservation.prenom,
          {
            conducteur_prenom: trajet.conducteur_prenom,
            depart: trajet.depart,
            destination: trajet.destination,
            date_trajet: dateFormatee,
            heure_depart: trajet.heure_depart,
            montant_rembourse: montantRembourse,
            methode: reservation.methode || 'Escrow',
            raison: reason,
            trajet_id: id,
            conducteur_id: trajet.conducteur_id
          }
        );

        // Notification dans le système
        const notificationId = crypto.randomUUID();
        const notificationMessage = reason 
          ? `Trajet annulé par ${trajet.conducteur_prenom} : ${reason}. Remboursement: ${montantRembourse} FDJ. Évaluez le conducteur.`
          : `Trajet annulé - ${trajet.conducteur_prenom} a annulé le trajet ${trajet.depart} → ${trajet.destination} du ${dateFormatee}. Remboursement: ${montantRembourse} FDJ`;
        
        await notificationConnection.execute(
          `INSERT INTO notification (id, utilisateur_id, type, titre, message, lien, lu, date_creation)
           VALUES (?, ?, 'reservation', ?, ?, ?, ?, NOW())`,
          [
            notificationId,
            reservation.passager_id,
            `Trajet annulé - ${trajet.conducteur_prenom}`,
            notificationMessage,
            `/review/${id}/${trajet.conducteur_id}`,
            0,
            0
          ]
        );

      } catch (emailErr) {
        console.error(`[EMAIL] Erreur envoi email annulation au passager ${reservation.email}:`, emailErr);
      }
    }

    notificationConnection.release();
    return { success: true, trajetsAnnules: reservations.length };

  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
};

const updateTrip = async (id, data) => {
  const { prix, places, heure_depart, statut } = data;
  // Ajout de la mise à jour du statut (ex: passer de 'active' à 'termine')
  const sql = "UPDATE trajet SET prix = ?, places = ?, heure_depart = ?, statut = ? WHERE id = ?";
  const [result] = await db.promise().execute(sql, [prix, places, heure_depart, statut || 'active', id]);
  return result;
};

module.exports = { 
  createTrip, 
  searchTrips,  
  getTripById,
  updateTripLocation, // Ajouté pour le suivi Mapbox en direct
  getTripsByUserId,
  getReservationsByUserId,
  deleteTrip,
  updateTrip,
  getPriceSuggestions  
};