const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Accès non autorisé. Token manquant." });
  }

  const token = authHeader.split(" ")[1];
  const secret = process.env.JWT_SECRET || "CLE_TEST_123";

  try {
    const decoded = jwt.verify(token, secret);
    req.user = decoded; // On ajoute les infos de l'utilisateur à la requête
    next();
  } catch (err) {
    console.error('🔴 JWT Verification Error:', err.message);
    return res.status(401).json({ error: "Token invalide ou expiré." });
  }
};

module.exports = authMiddleware;