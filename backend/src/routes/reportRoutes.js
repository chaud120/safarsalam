const express = require('express');
const router = express.Router();
const reportController = require('../controllers/reportController');

// Route pour soumettre un signalement
// URL finale : /api/reports/submit
router.post('/submit', reportController.createReport);

module.exports = router;