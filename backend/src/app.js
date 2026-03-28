const express = require("express");
const cors = require("cors");
const path = require("path"); // Utile pour les fichiers statiques
const app = express();

// --- IMPORTS DES MIDDLEWARES ---
const authMiddleware = require('./middleware/authMiddleware');

// --- IMPORTS DES ROUTES ---
// Note : Si ton dossier 'routes' est dans 'src', garde './routes/...'
// Si ton dossier 'routes' est à la racine de 'backend', utilise '../routes/...'
const reportRoutes = require('./routes/reportRoutes');
const inscriptionRoutes = require("./routes/inscription");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const reservationRoutes = require('./routes/reservationRoutes');
const tripRoutes = require('./routes/tripRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const paiementRoutes = require('./routes/paiementRoutes');
const messageRoutes = require('./routes/messageRoutes');
const adminRoutes = require('./routes/adminRoutes');
const evaluationRoutes = require('./routes/evaluationRoutes'); 

// --- MIDDLEWARES ---
app.use(express.json());

app.use(cors({
  origin: ["http://localhost:8080", "http://localhost:5173"], // On ajoute les deux ports courants du frontend
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  credentials: true
}));

// --- ROUTES API ---
app.use("/api/inscription", inscriptionRoutes);
app.use("/api/auth", authRoutes);
app.use('/api/reservations', reservationRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/paiements', paiementRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/messages', messageRoutes); // Route pour le chat
app.use('/api/evaluations', evaluationRoutes); // Routes pour les évaluations
app.use('/api/admin', adminRoutes); // Routes d'administration

// --- FICHIERS STATIQUES ---
// On s'assure que le chemin vers 'uploads' est correct même depuis le dossier 'src'
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// --- GESTION 404 ---
app.use((req, res) => {
  res.status(404).json({ erreur: "Route non trouvée sur le serveur SafarSalam" });
});

module.exports = app;