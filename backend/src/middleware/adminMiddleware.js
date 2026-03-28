const jwt = require("jsonwebtoken");
const poolBase = require("../db");
const db = poolBase.promise(); // Convert to promise-based interface

/**
 * Middleware pour vérifier que l'utilisateur est un administrateur
 * Vérifie le JWT et que le champ 'role' de la table utilisateur est 'admin'
 */
const adminMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ error: "Accès non autorisé. Token manquant." });
    }

    const token = authHeader.split(" ")[1];
    const secret = process.env.JWT_SECRET || "CLE_TEST_123";

    try {
      const decoded = jwt.verify(token, secret);
      
      // Si le token est déjà admin (admin login), on autorise directement
      if (decoded.isAdmin || decoded.role === 'admin') {
        req.user = { ...decoded };
        return next();
      }

      // Vérifier que l'utilisateur a un rôle admin dans la table utilisateur
      const [rows] = await db.query(
        "SELECT role, suspendu FROM utilisateur WHERE id = ?",
        [decoded.userId]
      );

      if (!rows || rows.length === 0) {
        return res.status(401).json({ error: "Utilisateur non trouvé." });
      }

      if (rows[0].role !== 'admin') {
        return res.status(403).json({ error: "Accès refusé. Vous n'êtes pas administrateur." });
      }

      if (rows[0].suspendu === 1) {
        return res.status(403).json({ error: "Compte administrateur suspendu." });
      }

      req.user = { ...decoded, role: rows[0].role };
      next();
    } catch (err) {
      console.error('🔴 JWT Verification Error (Admin):', err.message);
      return res.status(401).json({ error: "Token invalide ou expiré." });
    }
  } catch (err) {
    console.error("Admin middleware error:", err);
    res.status(500).json({ error: "Erreur serveur." });
  }
};

module.exports = adminMiddleware;
