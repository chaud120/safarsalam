const express = require('express');
const router = express.Router();
const evaluationController = require('../controllers/evaluationController');

// Créer une évaluation
router.post('/create', evaluationController.createEvaluation);

// Récupérer les évaluations d'un utilisateur (comme destinataire)
router.get('/user/:userId', evaluationController.getEvaluationsForUser);

// Récupérer les évaluations qu'un utilisateur a laissées
router.get('/from-user/:userId', evaluationController.getEvaluationsFromUser);

// Récupérer les évaluations d'un trajet
router.get('/trip/:tripId', evaluationController.getEvaluationsForTrip);

module.exports = router;
