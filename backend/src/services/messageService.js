const db = require("../db"); // Chemin vers ta config DB
const crypto = require("crypto");

const messageService = {
    // 1. Créer et enregistrer un message
    envoyerMessage: async (trajet_id, expediteur_id, destinataire_id, contenu, image = null) => {
        const id = crypto.randomUUID();
        // ✅ Si contenu est null mais on a une image, utiliser une valeur par défaut
        const contenuFinal = contenu || (image ? '[Image]' : '');
        
        const query = `
            INSERT INTO message (id, trajet_id, expediteur_id, destinataire_id, contenu, image, date_envoi, lu)
            VALUES (?, ?, ?, ?, ?, ?, NOW(), 0)
        `;
        await db.promise().execute(query, [id, trajet_id, expediteur_id, destinataire_id, contenuFinal, image]);
        return id;
    },

    // 2. Récupérer la discussion entre deux utilisateurs pour un trajet
    getConversation: async (trajetId, monId, interlocuteurId) => {
        const query = `
            SELECT m.*, u.prenom as expediteur_prenom, u.avatar as expediteur_avatar
            FROM message m
            LEFT JOIN utilisateur u ON m.expediteur_id = u.id
            WHERE m.trajet_id = ?
            AND (
                (m.expediteur_id = ? AND m.destinataire_id = ?) OR
                (m.expediteur_id = ? AND m.destinataire_id = ?)
            )
            ORDER BY m.date_envoi ASC
        `;
        const [rows] = await db.promise().execute(query, [trajetId, monId, interlocuteurId, interlocuteurId, monId]);
        return rows;
    },

    // 3. Marquer les messages comme vus
    marquerCommeLu: async (trajetId, monId, expediteurId) => {
        const query = `
            UPDATE message 
            SET lu = 1 
            WHERE trajet_id = ? AND destinataire_id = ? AND expediteur_id = ? AND lu = 0
        `;
        await db.promise().execute(query, [trajetId, monId, expediteurId]);
    },

    // 4. Liste des discussions (Inbox) - VERSION ROBUSTE
getListeDiscussions: async (userId) => {
    console.log("--- DEBUG SQL SERVICE ---");
    console.log("ID recherché :", userId);

    // Requête nettoyée et simplifiée
    const query = `
      SELECT 
        m.trajet_id,
        m.contenu AS dernier_message,
        m.date_envoi,
        m.lu,
        u.id AS interlocuteur_id,
        u.nom AS interlocuteur_nom,
        u.prenom AS interlocuteur_prenom,
        u.avatar AS interlocuteur_avatar,
        t.depart,
        t.destination
      FROM message m
      INNER JOIN (
        SELECT MAX(date_envoi) as max_date
        FROM message
        WHERE expediteur_id = ? OR destinataire_id = ?
        GROUP BY trajet_id, IF(expediteur_id = ?, destinataire_id, expediteur_id)
      ) last_m ON m.date_envoi = last_m.max_date
      LEFT JOIN utilisateur u ON u.id = IF(m.expediteur_id = ?, m.destinataire_id, m.expediteur_id)
      LEFT JOIN trajet t ON t.id = m.trajet_id
      WHERE m.expediteur_id = ? OR m.destinataire_id = ?
      ORDER BY m.date_envoi DESC
    `;

    try {
        // On s'assure que userId est bien une string propre
        const cleanId = String(userId).trim();

        const [rows] = await db.promise().execute(query, [
            cleanId, cleanId, cleanId, // Sous-requête
            cleanId,                   // Join utilisateur
            cleanId, cleanId           // Where final
        ]);

        console.log("Succès SQL ! Lignes trouvées :", rows.length);
        return rows;
    } catch (error) {
        console.error("ERREUR SQL DÉTAILLÉE :", error);
        throw error;
    }
}
};

module.exports = messageService;