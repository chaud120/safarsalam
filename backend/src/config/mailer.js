const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587, // On passe au port 587
  secure: false, // Doit être false pour le port 587
  auth: {
    user: "hackersbro2004@gmail.com",
    pass: "dzovqqtjxqenerie", // Sans espaces
  },
  tls: {
    // Force l'utilisation de TLS
    ciphers: 'SSLv3',
    rejectUnauthorized: false
  },
  family: 4 // On garde le forçage IPv4
});

// Test de connexion
transporter.verify((error, success) => {
  if (error) {
    console.log("Erreur de configuration mailer :", error);
  }
});

module.exports = transporter;