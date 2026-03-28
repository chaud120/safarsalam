// routes/reservationRoutes.js — VERSION COMPLÈTE
const express = require('express');
const router = express.Router();
const reservationCtrl = require('../controllers/reservationController');

// ── PASSAGER ──────────────────────────────────────────────────────────────────
// Créer une réservation
router.post('/create', reservationCtrl.creerReservation);

// Récupérer les réservations d'un passager  ← C'ÉTAIT MANQUANT
router.get('/user/:passager_id', reservationCtrl.getReservationsPourPassager);

// ── CONDUCTEUR ────────────────────────────────────────────────────────────────
// Récupérer les demandes reçues par un conducteur
router.get('/conducteur/:conducteur_id', reservationCtrl.getReservationsPourConducteur);

// Accepter / Refuser une réservation
router.put('/statut/:reservation_id', reservationCtrl.modifierStatutReservation);

module.exports = router;