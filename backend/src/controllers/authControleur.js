const db = require("../db"); // Vérifie bien le chemin vers ta config DB
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const maintenanceConfig = require('../config/maintenance');

exports.login = (req, res) => {
  if (maintenanceConfig.isMaintenanceEnabled()) {
    return res.status(503).json({ erreur: "Maintenance en cours, connexion temporairement désactivée." });
  }

  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ erreur: "Veuillez remplir tous les champs." });
  }

  // 1. Chercher l'utilisateur
  const sql = "SELECT * FROM utilisateur WHERE email = ?";
  db.query(sql, [email], async (err, results) => {
    if (err) return res.status(500).json({ erreur: "Erreur serveur" });

    if (results.length === 0) {
      return res.status(401).json({ erreur: "Identifiants incorrects." });
    }

    const user = results[0];

    // 2. Vérifier si l'utilisateur est suspendu
    if (user.suspendu === 1) {
      const raison = user.raison_suspendu ? `Raison : ${user.raison_suspendu}` : "Votre compte a été suspendu.";
      return res.status(403).json({ 
        erreur: `Votre compte est suspendu. ${raison} Veuillez contacter le support.` 
      });
    }

    // 3. Vérification du champ 'verifie' (0 ou 1)
    if (user.verifie === 0) {
      return res.status(403).json({ 
        erreur: "Compte non activé. Veuillez valider votre email avant de vous connecter." 
      });
    }

    // 4. Comparer les mots de passe
    const match = await bcrypt.compare(password, user.mot_de_passe);
    if (!match) {
      return res.status(401).json({ erreur: "Identifiants incorrects." });
    }

    // 5. Générer le Token de session avec ROLE
    const token = jwt.sign(
      { userId: user.id, nom: user.nom, role: user.role || 'user' },
      process.env.JWT_SECRET || "CLE_TEST_123",
      { expiresIn: "7d" }
    );

    // 6. Réponse avec ROLE
    res.json({
      succes: true,
      token,
      user: { 
        id: user.id,
        nom: user.nom,
        prenom: user.prenom,
        email: user.email,
        telephone: user.telephone,
        avtar: user.avatar,
        role: user.role || 'user',
        date_inscription: user.date_inscription
       }
    });
  });
};

// Mot de passe oublié : Générer un lien et envoyer l'email
exports.forgotPassword = (req, res) => {
  const { email } = req.body;

  db.query("SELECT id, prenom FROM utilisateur WHERE email = ?", [email], async (err, results) => {
    if (err) return res.status(500).json({ erreur: "Erreur serveur" });
    
    if (results.length === 0) {
      // Sécurité : On peut aussi dire "Email envoyé" même si l'user n'existe pas 
      // pour éviter le "User Enumeration", mais ici on reste explicite.
      return res.status(404).json({ erreur: "Aucun compte associé à cet email." });
    }

    const user = results[0];
    const token = jwt.sign(
      { userId: user.id, purpose: "reset_password" },
      process.env.JWT_SECRET || "CLE_TEST_123",
      { expiresIn: "30m" } // Valide seulement 30 minutes
    );

    // Adapte l'URL selon ton port frontend (ex: 8080 ou 5173)
    const resetLink = `http://${process.env.FRONTEND_IP || "localhost"}:${process.env.FRONTEND_PORT || "8080"}/reset-password?token=${token}`;

    try {
      const emailService = require("../services/emailService"); 
      await emailService.envoyerEmailMdpOublie(email, user.prenom, resetLink);
      res.json({ succes: true, message: "Email de réinitialisation envoyé." });
    } catch (error) {
      res.status(500).json({ erreur: "Erreur lors de l'envoi de l'email." });
    }
  });
};

// Réinitialisation effective du mot de passe
exports.resetPassword = async (req, res) => {
  const { token, password } = req.body;

  if (!token || !password) {
    return res.status(400).json({ erreur: "Données manquantes." });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "CLE_TEST_123");
    
    if (decoded.purpose !== "reset_password") {
       return res.status(401).json({ erreur: "Token invalide pour cet usage." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    db.query("UPDATE utilisateur SET mot_de_passe = ? WHERE id = ?", [hashedPassword, decoded.userId], (err) => {
      if (err) return res.status(500).json({ erreur: "Erreur lors de la mise à jour." });
      res.json({ succes: true, message: "Mot de passe modifié avec succès." });
    });
  } catch (error) {
    res.status(401).json({ erreur: "Le lien est invalide ou a expiré." });
  }
};

// Admin Login (utilisateur table, role admin)
exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Email et mot de passe requis." });
    }

    const pool = require("../db");
    const db = pool.promise();

    // Query user table instead of administrateur table
    const [adminRows] = await db.query("SELECT * FROM utilisateur WHERE email = ?", [email]);

    if (!adminRows || adminRows.length === 0) {
      return res.status(401).json({ error: "Identifiants administrateur incorrects." });
    }

    const admin = adminRows[0];
    const allowedRoles = ['admin'];

    if (!allowedRoles.includes(admin.role)) {
      return res.status(403).json({ error: "Compte non autorisé comme administrateur." });
    }

    if (admin.suspendu === 1) {
      return res.status(403).json({ error: "Compte administrateur suspendu." });
    }

    const match = await bcrypt.compare(password, admin.mot_de_passe);
    if (!match) {
      return res.status(401).json({ error: "Identifiants administrateur incorrects." });
    }

    const token = jwt.sign(
      { userId: admin.id, nom: admin.nom, role: admin.role, isAdmin: true },
      process.env.JWT_SECRET || "CLE_TEST_123",
      { expiresIn: "7d" }
    );

    // Si colonne derniere_connexion existe, nous pourrions la mettre à jour. Optionnel.
    // await db.query("UPDATE utilisateur SET derniere_connexion = NOW() WHERE id = ?", [admin.id]).catch(() => {});

    res.json({
      success: true,
      token,
      admin: {
        id: admin.id,
        name: admin.nom,
        email: admin.email,
        role: admin.role,
      }
    });
  } catch (err) {
    console.error("Admin login error:", err);
    res.status(500).json({ error: "Erreur serveur lors de la connexion administrateur." });
  }
};