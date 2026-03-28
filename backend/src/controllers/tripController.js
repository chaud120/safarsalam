const tripService = require('../services/tripService');

// --- NOUVEAUTÉ : Suggestions de prix ---
exports.getPriceSuggestionsRoute = async (req, res) => {
  try {
    const { depart, destination } = req.query;

    if (!depart || !destination) {
      return res.status(400).json({ 
        success: false, 
        message: "Départ et destination sont requis pour les suggestions." 
      });
    }

    const suggestions = await tripService.getPriceSuggestions(depart, destination);
    
    // On retourne les données, même si le tableau est vide []
    res.status(200).json(suggestions);
  } catch (error) {
    console.error("Erreur dans getPriceSuggestionsRoute:", error);
    res.status(500).json({ 
      success: false, 
      message: "Erreur serveur lors de la récupération des prix." 
    });
  }
};

// Publier un trajet
exports.publishTrip = async (req, res) => {
  try {
    const result = await tripService.createTrip(req.body);
    res.status(201).json({
      success: true,
      message: "Trajet créé avec succès",
      id: result.id
    });
  } catch (error) {
    console.error("Erreur MySQL:", error);
    res.status(500).json({ 
      success: false, 
      message: "Erreur lors de l'insertion en base de données",
      error: error.message 
    });
  }
};

// Rechercher des trajets
exports.searchTrips = async (req, res) => {
  try {
    const { from, to, date, seats } = req.query;
    const trips = await tripService.searchTrips({
      from,
      to,
      date,
      seats: parseInt(seats) || 1
    });
    res.status(200).json(trips);
  } catch (error) {
    console.error("Erreur Recherche:", error);
    res.status(500).json({ success: false, message: "Erreur lors de la recherche" });
  }
};

// Récupérer un trajet par son ID
exports.getTripById = async (req, res) => {
  try {
    const { id } = req.params;
    const trip = await tripService.getTripById(id);
    if (!trip) return res.status(404).json({ message: "Trajet non trouvé" });
    res.status(200).json(trip);
  } catch (error) {
    res.status(500).json({ message: "Erreur serveur", error: error.message });
  }
};

// Récupérer les trajets d'un utilisateur
exports.getUserTrips = async (req, res) => {
  try {
    const { userId } = req.params;
    const trips = await tripService.getTripsByUserId(userId);
    res.status(200).json(trips);
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Mise à jour GPS
exports.updateLocation = async (req, res) => {
  try {
    const { id } = req.params;
    const { latitude, longitude } = req.body;
    if (!latitude || !longitude) return res.status(400).json({ message: "Coordonnées manquantes" });
    await tripService.updateTripLocation(id, latitude, longitude);
    res.status(200).json({ success: true, message: "Localisation mise à jour" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Mettre à jour un trajet
exports.updateTrip = async (req, res) => {
  try {
    const { id } = req.params;
    await tripService.updateTrip(id, req.body);
    res.status(200).json({ success: true, message: "Trajet mis à jour" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};

// Supprimer un trajet
exports.deleteTrip = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    await tripService.deleteTrip(id, reason);
    res.status(200).json({ success: true, message: "Trajet supprimé" });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
};