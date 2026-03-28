const db = require("../db"); // fichier db.js avec mysql2
const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken"); // On ajoute JWT
const emailService = require("../services/emailService");
const systemSettings = require("../config/systemSettings");

// --- CONFIGURATION ---
// En production, mets cette clé dans un fichier .env
const JWT_SECRET = process.env.JWT_SECRET;

// Étape 1: Email
exports.verifierEmail = (req, res) => {
  const { email } = req.body;
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return res.status(400).json({ erreur: "Email invalide" });

  const sql = "SELECT * FROM utilisateur WHERE email = ?";
  db.query(sql, [email], (err, results) => {
    if (err) return res.status(500).json({ erreur: err.message });
    if (results.length > 0) return res.status(400).json({ erreur: "Email déjà utilisé" });
    res.json({ succes: true });
  });
};

// Étape 2: Mot de passe
exports.verifierMotDePasse = (req, res) => {
  const { mot_de_passe } = req.body;
  const estValide = mot_de_passe &&
                    mot_de_passe.length >= 8 &&
                    /[a-zA-Z]/.test(mot_de_passe) &&
                    /\d/.test(mot_de_passe) &&
                    /[^a-zA-Z0-9]/.test(mot_de_passe);

  if (!estValide) {
    return res.status(400).json({
      erreur: "Mot de passe invalide (8+ caractères, 1 lettre, 1 chiffre, 1 spécial)."
    });
  }
  res.json({ succes: true });
};

// Étape 3: Téléphone
exports.verifierTelephone = (req, res) => {
  const { telephone } = req.body;
  if (!/^77\d{6}$/.test(telephone)) return res.status(400).json({ erreur: "Le numéro doit commencer par 77." });

  const sql = "SELECT * FROM utilisateur WHERE telephone = ?";
  db.query(sql, [telephone], (err, results) => {
    if (err) return res.status(500).json({ erreur: err.message });
    if (results.length > 0) return res.status(400).json({ erreur: "Numéro déjà utilisé" });
    res.json({ succes: true });
  });
};

// Étape finale: Créer utilisateur + Envoi Email avec JWT
exports.creerUtilisateur = async (req, res) => {
  const { email, prenom, nom, date_naissance, genre, mot_de_passe, telephone, opt_out_email, opt_out_phone } = req.body;

  const settings = systemSettings.getSettings();
  if (settings.maintenanceMode) {
    return res.status(503).json({ erreur: "Inscription momentanément désactivée (maintenance)." });
  }

  if (!settings.registrationEnabled) {
    return res.status(403).json({ erreur: "Les inscriptions sont actuellement fermées." });
  }

  try {
    const id = crypto.randomUUID();
    const hash = await bcrypt.hash(mot_de_passe, 10);

    // 1. GÉNÉRER LE TOKEN JWT (Expire dans 24h)
    // On met l'ID de l'utilisateur dedans
    // On utilise une clé fixe pour le test
    const token = jwt.sign({ userId: id }, "CLE_TEST_123");

    // 2. INSERTION (Remarque : on n'insère plus le token en BDD)
    const sql = `
      INSERT INTO utilisateur (id, email, prenom, nom, date_naissance, genre, mot_de_passe, telephone, opt_out_email, opt_out_phone, verifie)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
    `;
    
    const values = [id, email, prenom, nom, date_naissance, genre, hash, telephone, opt_out_email ? 1 : 0, opt_out_phone ? 1 : 0];

    db.query(sql, values, async (err) => {
      if (err) return res.status(500).json({ erreur: err.message });

      try {
        // 3. ENVOI DU MAIL (On envoie le JWT généré)
        await emailService.envoyerEmailValidation(email, prenom, token);
        
        res.json({ 
          succes: true, 
          utilisateurId: id, 
          message: "Utilisateur créé. Email de validation envoyé." 
        });
      } catch (mailErr) {
        console.error("Erreur Mailer:", mailErr);
        res.json({ succes: true, message: "Compte créé, mais erreur d'envoi d'email." });
      }
    });
  } catch (err) {
    res.status(500).json({ erreur: "Erreur serveur" });
  }
};
// backend/controllers/inscriptionControleur.js

exports.confirmerEmail = (req, res) => {
  const { token } = req.query;

  if (!token) return res.status(400).json({ erreur: "Token manquant" });

  // 1. Vérifier le JWT (On enlève ignoreExpiration pour que la sécurité soit réelle)
  jwt.verify(token, "CLE_TEST_123", (err, decoded) => {
    if (err) {
      console.log("ERREUR TOKEN :", err.name);
      const message = err.name === "TokenExpiredError" 
        ? "Ce lien a expiré (validité 24h)." 
        : "Le lien de validation est invalide.";
      return res.status(401).json({ erreur: message });
    }

    const utilisateurId = decoded.userId;

    // 2. Vérification en base de données
    const sqlCheck = "SELECT verifie FROM utilisateur WHERE id = ?";
    db.query(sqlCheck, [utilisateurId], (err, results) => {
      if (err) return res.status(500).json({ erreur: "Erreur serveur" });
      
      if (results.length === 0) {
        return res.status(404).json({ erreur: "Utilisateur introuvable." });
      }

      // MODIFICATION ICI : 
      // Si l'utilisateur est déjà vérifié, au lieu de mettre une erreur "Lien utilisé",
      // on considère que c'est un succès (peut-être un double clic ou un refresh de page).
      if (results[0].verifie === 1) {
        return res.json({ 
          succes: true, 
          dejaVerifie: true, 
          message: "Votre compte est déjà activé. Vous pouvez vous connecter." 
        });
      }

      // 3. Activation du compte
      const sqlUpdate = "UPDATE utilisateur SET verifie = 1 WHERE id = ?";
      db.query(sqlUpdate, [utilisateurId], (err, result) => {
        if (err) return res.status(500).json({ erreur: "Erreur lors de l'activation." });
        
        // Optionnel : Tu peux aussi générer un token de connexion (Login) ici 
        // pour connecter l'utilisateur automatiquement après clic.
        res.json({ 
          succes: true, 
          message: "Félicitations ! Votre compte est maintenant activé." 
        });
      });
    });
  });
};

exports.renvoyerEmailConfirmation = (req, res) => {
  const { email } = req.body;

  const sql = "SELECT id, prenom, verifie FROM utilisateur WHERE email = ?";
  db.query(sql, [email], async (err, results) => {
    if (err) return res.status(500).json({ erreur: "Erreur serveur" });
    if (results.length === 0) return res.status(404).json({ erreur: "Utilisateur introuvable" });
    if (results[0].verifie === 1) return res.status(400).json({ erreur: "Compte déjà vérifié" });

    try {
      // On génère un nouveau token JWT
      const token = jwt.sign({ userId: results[0].id }, "CLE_TEST_123");
      
      // On réutilise ton service email
      await emailService.envoyerEmailValidation(email, results[0].prenom, token);
      
      res.json({ succes: true, message: "Nouveau lien envoyé !" });
    } catch (error) {
      res.status(500).json({ erreur: "Échec de l'envoi de l'email" });
    }
  });
};