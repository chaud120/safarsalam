require('dotenv').config();
const http = require("http");
const app = require("./src/app"); 
const os = require("os");
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const initDB = require("./src/init-db");

const PORT = process.env.PORT || 5000;

// Initialize database tables on startup (non-blocking)
initDB().catch(err => console.error("DB Init error caught:", err));

// 1. Création du serveur HTTP (Nécessaire pour Socket.io)
const server = http.createServer(app);

// 2. Configuration de Socket.io avec AUTHENTIFICATION
const io = new Server(server, {
  cors: {
    origin: ["http://localhost:8080", "http://localhost:8083", "http://localhost:5173"],
    methods: ["GET", "POST"],
    credentials: true
  },
  // ✅ Middleware d'authentification
  auth: (socket, next) => {
    const token = socket.handshake.auth.token;
    
    if (!token) {
      return next(new Error('Authentication error - pas de token'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || "ton_secret_ici");
      // ✅ Stocker l'utilisateur connecté dans le socket
      socket.userId = decoded.id;
      socket.userEmail = decoded.email;
      socket.userName = decoded.prenom;
      next();
    } catch (err) {
      return next(new Error('Authentication error - token invalide'));
    }
  }
});

app.set("io", io);

// 3. Logique du Chat en temps réel
io.on("connection", (socket) => {
  console.log(`✅ Client authentifié connecté : ${socket.id} (User: ${socket.userName} - ${socket.userEmail})`);

  // ✅ Rejoindre une discussion spécifique (basée sur l'ID du trajet)
  socket.on("join_chat", (trajetId) => {
    console.log(`👤 ${socket.userName} a rejoint le salon trajet : ${trajetId}`);
    socket.join(trajetId);
    
    // Notifier les autres que cet utilisateur a rejoint
    socket.to(trajetId).emit("user_joined", {
      userId: socket.userId,
      userName: socket.userName,
      message: `${socket.userName} a rejoint le chat`
    });
  });

  // ✅ Diffusion du message aux autres participants (avec authentification)
  socket.on("send_message", (data) => {
    // Vérifier que le message vient de l'utilisateur connecté
    if (data.de_utilisateur_id === socket.userId) {
      // On renvoie le message à tout le monde dans le salon du trajet
      io.to(data.trajet_id).emit("receive_message", data);
      console.log(`💬 Message de ${socket.userName} dans trajet ${data.trajet_id}`);
    } else {
      console.warn(`⚠️ Tentative d'usurpation d'identité : ${socket.id}`);
      socket.emit("auth_error");
    }
  });

  socket.on("disconnect", () => {
    console.log(`❌ Client déconnecté : ${socket.id} (${socket.userName})`);
  });

  // ✅ Gestion des erreurs d'authentification
  socket.on("error", (error) => {
    console.error(`Error from ${socket.id}:`, error);
  });
});

// 4. Fonction pour récupérer l'IP locale (ta fonction d'origine)
function getLocalIP() {
  const interfaces = os.networkInterfaces();
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }
  return "localhost";
}

const LOCAL_IP = getLocalIP();

// 5. Lancement du serveur (on utilise server.listen au lieu de app.listen)
server.listen(PORT, "0.0.0.0", () => {
  console.log(`✅ Serveur SafarSalam démarré`);
  console.log(`   Local  : http://localhost:${PORT}`);
  console.log(`   Réseau : http://${LOCAL_IP}:${PORT}  ← utilise cette IP dans ton frontend config.ts`);
});