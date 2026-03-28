const reportService = require('../services/reportService');

exports.createReport = async (req, res) => {
  try {
    // Extraction des données selon ton schéma SQL
    const { trajet_id, de_utilisateur_id, a_utilisateur_id, type, raison, description } = req.body;

    // Validation minimale
    if (!de_utilisateur_id || !type || !raison) {
      return res.status(400).json({ 
        success: false, 
        message: "Les informations de base du signalement sont requises." 
      });
    }

    const result = await reportService.createReport(req.body);

    res.status(201).json({
      success: true,
      message: "Signalement enregistré avec succès",
      id: result.id
    });
  } catch (error) {
    console.error("Erreur dans createReport:", error);
    res.status(500).json({ 
      success: false, 
      message: "Erreur serveur lors de l'envoi du signalement.",
      error: error.message 
    });
  }
};