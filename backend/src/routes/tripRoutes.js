const express = require('express');
const router = express.Router();
const tripController = require('../controllers/tripController');

// --- 1. ROUTES FIXES & RECHERCHE (Toujours avant /:id) ---

// Publier un nouveau trajet
router.post('/publish', tripController.publishTrip);

// Rechercher des trajets
router.get('/search', tripController.searchTrips);

// ✅ NOUVELLE ROUTE : Suggestions de prix
// Placée avant /:id pour éviter qu'Express ne confonde "price-suggestions" avec un ID
router.get('/price-suggestions', tripController.getPriceSuggestionsRoute);


// --- 2. ROUTES AVEC PRÉFIXE ---

// Récupérer les trajets d'un utilisateur
router.get('/user/:userId', tripController.getUserTrips);


// --- 3. ROUTES DYNAMIQUES (Paramètre :id à la fin) ---

// Récupérer un trajet par son ID
router.get('/:id', tripController.getTripById);

// Mettre à jour un trajet
router.put('/:id', tripController.updateTrip);

// Mise à jour GPS
router.patch('/:id/location', tripController.updateLocation);

// Supprimer un trajet
router.delete('/:id', tripController.deleteTrip);

module.exports = router;