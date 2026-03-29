const pool = require("./db").promise();

const tables = `
CREATE TABLE IF NOT EXISTS utilisateur (
  id varchar(191) NOT NULL,
  nom varchar(191) NOT NULL,
  prenom varchar(191) NOT NULL,
  email varchar(191) NOT NULL,
  mot_de_passe varchar(191) NOT NULL,
  telephone varchar(191) NOT NULL,
  avatar varchar(191) DEFAULT NULL,
  date_naissance datetime(3) NOT NULL,
  verifie tinyint(1) NOT NULL DEFAULT 0,
  super_conducteur tinyint(1) NOT NULL DEFAULT 0,
  date_inscription datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  genre enum('femme','homme') DEFAULT NULL,
  role enum('user','admin','','') NOT NULL DEFAULT 'user',
  suspendu tinyint(1) NOT NULL DEFAULT 0,
  raison_suspendu varchar(255) DEFAULT NULL,
  date_suspension datetime(3) DEFAULT NULL,
  opt_out_email tinyint(1) NOT NULL DEFAULT 0,
  opt_out_phone tinyint(1) NOT NULL DEFAULT 0,
  PRIMARY KEY (id),
  UNIQUE KEY Utilisateur_email_key (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS trajet (
  id varchar(191) NOT NULL,
  conducteur_id varchar(191) NOT NULL,
  depart varchar(191) NOT NULL,
  destination varchar(191) NOT NULL,
  date_trajet date NOT NULL,
  heure_depart varchar(191) NOT NULL,
  prix double NOT NULL,
  places int NOT NULL,
  statut enum('active','termine','annule','complet') NOT NULL DEFAULT 'active',
  description varchar(191) DEFAULT NULL,
  preferences json DEFAULT NULL,
  motif_annulation text,
  suspendu tinyint(1) NOT NULL DEFAULT 0,
  raison_suspension varchar(255) DEFAULT NULL,
  date_suspension datetime(3) DEFAULT NULL,
  PRIMARY KEY (id),
  KEY Trajet_conducteur_id_fkey (conducteur_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reservation (
  id varchar(191) NOT NULL,
  trajet_id varchar(191) NOT NULL,
  passager_id varchar(191) NOT NULL,
  message_passager text,
  nombre_places int NOT NULL,
  statut enum('en_attente','accepte','refuse','annule') NOT NULL DEFAULT 'en_attente',
  date_creation datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY Reservation_trajet_id_fkey (trajet_id),
  KEY Reservation_passager_id_fkey (passager_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS paiement (
  id varchar(191) NOT NULL,
  reservation_id varchar(191) NOT NULL,
  passager_id varchar(191) NOT NULL,
  conducteur_id varchar(191) NOT NULL,
  montant double NOT NULL,
  methode enum('d_money','waafi') NOT NULL,
  statut enum('en_attente','bloque','libere','rembourse','echoue') NOT NULL DEFAULT 'en_attente',
  telephone_payeur varchar(50) NOT NULL,
  reference_externe varchar(191) DEFAULT NULL,
  date_creation datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  date_liberation datetime(3) DEFAULT NULL,
  PRIMARY KEY (id),
  KEY Paiement_reservation_id_fkey (reservation_id),
  KEY Paiement_passager_id_fkey (passager_id),
  KEY Paiement_conducteur_id_fkey (conducteur_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS message (
  id varchar(191) NOT NULL,
  trajet_id varchar(191) NOT NULL,
  expediteur_id varchar(191) NOT NULL,
  destinataire_id varchar(191) NOT NULL,
  contenu text NOT NULL,
  image varchar(500) DEFAULT NULL,
  lu tinyint(1) NOT NULL DEFAULT 0,
  date_envoi datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY Message_trajet_id_fkey (trajet_id),
  KEY Message_expediteur_id_fkey (expediteur_id),
  KEY Message_destinataire_id_fkey (destinataire_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS notification (
  id varchar(191) NOT NULL,
  utilisateur_id varchar(191) NOT NULL,
  type enum('reservation','trajet','systeme','message') NOT NULL,
  titre varchar(191) NOT NULL,
  message varchar(191) NOT NULL,
  lu tinyint(1) NOT NULL DEFAULT 0,
  lien varchar(191) DEFAULT NULL,
  date_creation datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY Notification_utilisateur_id_fkey (utilisateur_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS signalement (
  id varchar(191) NOT NULL,
  trajet_id varchar(191) DEFAULT NULL,
  de_utilisateur_id varchar(191) NOT NULL,
  a_utilisateur_id varchar(191) DEFAULT NULL,
  type enum('trajet','conducteur','passager') NOT NULL,
  raison varchar(191) NOT NULL,
  description varchar(191) DEFAULT NULL,
  statut enum('en_attente','revise','resolu') NOT NULL DEFAULT 'en_attente',
  date_creation datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY Signalement_trajet_id_fkey (trajet_id),
  KEY Signalement_de_utilisateur_id_fkey (de_utilisateur_id),
  KEY Signalement_a_utilisateur_id_fkey (a_utilisateur_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS evaluation (
  id varchar(191) NOT NULL,
  trajet_id varchar(191) NOT NULL,
  de_utilisateur_id varchar(191) NOT NULL,
  a_utilisateur_id varchar(191) NOT NULL,
  note double NOT NULL,
  commentaire varchar(191) DEFAULT NULL,
  type enum('passager_vers_conducteur','conducteur_vers_passager') NOT NULL,
  date_creation datetime(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  masque tinyint(1) NOT NULL DEFAULT 0,
  approuve tinyint(1) NOT NULL DEFAULT 1,
  raison_masquage varchar(255) DEFAULT NULL,
  PRIMARY KEY (id),
  KEY Evaluation_trajet_id_fkey (trajet_id),
  KEY Evaluation_de_utilisateur_id_fkey (de_utilisateur_id),
  KEY Evaluation_a_utilisateur_id_fkey (a_utilisateur_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
`;

async function initDB() {
  try {
    console.log("Initializing database...");
    console.log("MySQL Config:", {
      host: process.env.MYSQLHOST,
      user: process.env.MYSQLUSER,
      database: process.env.MYSQLDATABASE,
      port: process.env.MYSQLPORT
    });

    const sqlStatements = tables
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    console.log(`Found ${sqlStatements.length} SQL statements`);

    for (const statement of sqlStatements) {
      await pool.query(statement);
      console.log("✓ Table created/verified");
    }

    console.log("✓ Database initialized successfully");
  } catch (error) {
    console.error("✗ Error initializing database:", error.message);
    console.error("Full error:", error);
  }
}

module.exports = initDB;
