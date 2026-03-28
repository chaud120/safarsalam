const express = require("express");
const router = express.Router();
const authControleur = require("../controllers/authControleur");

router.post("/login", authControleur.login);
router.post("/forgot-password", authControleur.forgotPassword); 
router.post("/reset-password", authControleur.resetPassword);
router.post("/admin/login", authControleur.adminLogin);

module.exports = router;