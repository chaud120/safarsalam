const express = require("express");
const router = express.Router();
const inscriptionControleur = require("../controllers/inscriptionControleur");

// Routes d'inscription étape par étape
router.post("/email", inscriptionControleur.verifierEmail);
router.post("/mot-de-passe", inscriptionControleur.verifierMotDePasse);
router.post("/telephone", inscriptionControleur.verifierTelephone);
router.post("/finaliser", inscriptionControleur.creerUtilisateur);
// Validation de l'email via le lien reçu par courrier (appelé par ValiderEmail.tsx)
router.get("/confirm", inscriptionControleur.confirmerEmail);
module.exports = router;
router.post("/resend-confirmation", inscriptionControleur.renvoyerEmailConfirmation);