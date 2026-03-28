const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const db = require('../db');

// --- 1. CONFIGURATION DE MULTER ---
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/avatars/');
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'avatar-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

// --- 2. NOUVELLE ROUTE : RÉCUPÉRER LE PROFIL COMPLET (Backend de ta page DriverProfile) ---
router.get('/profile/:id', async (req, res) => {
  const { id } = req.params;

  try {
    // A. Récupérer les infos de l'utilisateur (on exclut le mot de passe par sécurité)
    const [userRows] = await db.promise().execute(
      `SELECT id, nom, prenom, email, telephone, avatar, verifie, super_conducteur, date_inscription 
       FROM utilisateur WHERE id = ?`,
      [id]
    );

    if (userRows.length === 0) {
      return res.status(404).json({ success: false, message: "Conducteur non trouvé" });
    }

    // B. Récupérer les avis (jointure pour avoir le nom de l'auteur de l'avis)
    const [reviewRows] = await db.promise().execute(
      `SELECT e.id, e.note, e.commentaire, e.date_creation, u.prenom, u.nom
       FROM evaluation e
       JOIN utilisateur u ON e.de_utilisateur_id = u.id
       WHERE e.a_utilisateur_id = ? AND e.type = 'passager_vers_conducteur'
       ORDER BY e.date_creation DESC`,
      [id]
    );

    // C. Compter le nombre de trajets déjà terminés par ce conducteur
    const [tripCount] = await db.promise().execute(
      `SELECT COUNT(*) as total FROM trajet WHERE conducteur_id = ? AND statut = 'termine'`,
      [id]
    );

    // D. Calculer la note moyenne (si des avis existent)
    const totalReviews = reviewRows.length;
    const averageRating = totalReviews > 0 
      ? (reviewRows.reduce((acc, rev) => acc + rev.note, 0) / totalReviews).toFixed(1)
      : "5.0";

    res.json({
      success: true,
      user: userRows[0],
      reviews: reviewRows,
      stats: {
        tripsCount: tripCount[0].total,
        averageRating: averageRating,
        reviewsCount: totalReviews
      }
    });

  } catch (error) {
    console.error("❌ Erreur récupération profil:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// --- 3. TES ROUTES EXISTANTES (Inchangées) ---

router.post('/upload-avatar', upload.single('avatar'), async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!req.file) {
      return res.status(400).json({ success: false, message: "Aucun fichier reçu" });
    }
    if (!userId || userId === "undefined") {
      return res.status(400).json({ success: false, message: "ID utilisateur manquant" });
    }

    const [user] = await db.promise().execute(
      'SELECT avatar FROM utilisateur WHERE id = ?', 
      [userId]
    );

    if (user.length > 0 && user[0].avatar) {
      const oldAvatarUrl = user[0].avatar;
      const oldFileName = oldAvatarUrl.split('/').pop();
      const oldFilePath = path.join(__dirname, '../../uploads/avatars', oldFileName);

      if (fs.existsSync(oldFilePath)) {
        fs.unlink(oldFilePath, (err) => {
          if (err) console.error("Erreur suppression ancien fichier:", err);
        });
      }
    }

    const newAvatarUrl = `http://${process.env.FRONTEND_IP || "localhost"}:${process.env.PORT || "5000"}/uploads/avatars/${req.file.filename}`;
    
    await db.promise().execute(
      'UPDATE utilisateur SET avatar = ? WHERE id = ?',
      [newAvatarUrl, userId]
    );

    res.json({ success: true, avatarUrl: newAvatarUrl });
  } catch (error) {
    console.error("❌ Erreur serveur upload:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

router.put('/update-profile', async (req, res) => {
  const { userId, prenom, nom, telephone } = req.body;

  if (!userId) {
    return res.status(400).json({ success: false, message: "ID utilisateur manquant" });
  }

  try {
    await db.promise().execute(
      'UPDATE utilisateur SET prenom = ?, nom = ?, telephone = ? WHERE id = ?',
      [prenom, nom, telephone, userId]
    );

    res.json({ success: true, message: "Profil mis à jour avec succès" });
  } catch (error) {
    console.error("❌ Erreur mise à jour profil:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;