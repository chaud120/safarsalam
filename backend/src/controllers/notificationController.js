const db = require('../db');

// Récupérer toutes les notifications d'un utilisateur spécifique
exports.getNotificationsByUserId = async (req, res) => {
  const { userId } = req.params;

  try {
    const [rows] = await db.promise().execute(
      `SELECT id, type, titre, message, lu, lien, date_creation 
       FROM notification 
       WHERE utilisateur_id = ? 
       ORDER BY date_creation DESC`, 
      [userId]
    );

    res.status(200).json(rows);
  } catch (error) {
    console.error("Erreur récupération notifications:", error);
    res.status(500).json({ error: "Erreur lors de la récupération des notifications" });
  }
};

// Marquer une notification spécifique comme lue
exports.markAsRead = async (req, res) => {
  const { id } = req.params;

  try {
    await db.promise().execute(
      "UPDATE notification SET lu = 1 WHERE id = ?",
      [id]
    );
    res.status(200).json({ success: true, message: "Notification marquée comme lue" });
  } catch (error) {
    console.error("Erreur mise à jour notification:", error);
    res.status(500).json({ error: "Erreur lors de la mise à jour" });
  }
};

// Optionnel : Tout marquer comme lu pour un utilisateur
exports.markAllAsRead = async (req, res) => {
    const { userId } = req.params;
    try {
      await db.promise().execute(
        "UPDATE notification SET lu = 1 WHERE utilisateur_id = ? AND lu = 0",
        [userId]
      );
      res.status(200).json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Erreur lors de la mise à jour globale" });
    }
};