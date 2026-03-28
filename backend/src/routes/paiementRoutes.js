const express = require('express');
const router = express.Router();
const {
  initierPaiement,
  libererFonds,
  rembourserPaiement,
  getStatutPaiement,
} = require('../controllers/paiementController');

router.post('/initier',    initierPaiement);
router.post('/liberer',    libererFonds);
router.post('/rembourser', rembourserPaiement);
router.get('/statut/:reservation_id', getStatutPaiement);

module.exports = router;