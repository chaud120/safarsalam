const poolBase = require("../db");
const db = poolBase.promise(); // Convert to promise-based interface
const bcrypt = require("bcrypt");
const crypto = require("crypto");

// ══════════════════════════════════════════
//  UTILISATEURS
// ══════════════════════════════════════════

const getUsers = async () => {
  const [rows] = await db.query(`
    SELECT
      u.id,
      u.nom,
      u.prenom,
      u.email,
      u.telephone,
      u.avatar,
      u.verifie,
      u.super_conducteur,
      u.role,
      u.suspendu,
      u.raison_suspendu,
      u.date_suspension,
      u.date_inscription,
      (SELECT COUNT(*) FROM trajet WHERE conducteur_id = u.id) AS nombre_trajets,
      (SELECT ROUND(COALESCE(AVG(note), 0), 1) FROM evaluation WHERE a_utilisateur_id = u.id) AS note_moyenne
    FROM utilisateur u
    ORDER BY u.date_inscription DESC
  `);
  return rows;
};

const suspendUser = async (id, raison = "") => {
  // Récupérer les informations complètes de l'utilisateur
  const [rows] = await db.query(
    "SELECT id, email, prenom, suspendu FROM utilisateur WHERE id = ?", 
    [id]
  );
  if (!rows.length) throw new Error("Utilisateur introuvable");
  
  const user = rows[0];
  const newStatus = user.suspendu ? 0 : 1;
  const dateSuspension = newStatus ? new Date() : null;
  
  // Mettre à jour la suspension et la raison
  await db.query(
    "UPDATE utilisateur SET suspendu = ?, raison_suspendu = ?, date_suspension = ? WHERE id = ?", 
    [newStatus, newStatus ? raison : null, dateSuspension, id]
  );
  
  return { 
    suspendu: newStatus, 
    email: user.email, 
    prenom: user.prenom,
    raison: raison 
  };
};

const deleteUser = async (id) => {
  const [result] = await db.query("DELETE FROM utilisateur WHERE id = ?", [id]);
  if (result.affectedRows === 0) throw new Error("Utilisateur introuvable");
  return { success: true };
};

// ══════════════════════════════════════════
//  ADMINISTRATEURS
// ══════════════════════════════════════════

const getAdmins = async () => {
  const [rows] = await db.query(
    "SELECT id, nom, prenom, email, role, suspendu, date_inscription FROM utilisateur WHERE role = 'admin' ORDER BY date_inscription DESC"
  );
  return rows.map((row) => ({
    id: row.id,
    name: `${row.prenom} ${row.nom}`,
    email: row.email,
    role: row.role,
    statut: row.suspendu === 1 ? 'inactif' : 'actif',
    date_creation: row.date_inscription,
  }));
};

const createAdmin = async ({ name, email, role = 'admin', permissions = [] }) => {
  const [rows] = await db.query("SELECT id FROM utilisateur WHERE email = ?", [email]);
  if (rows.length === 0) {
    throw new Error("Utilisateur introuvable. Créez d'abord le compte utilisateur.");
  }

  const userId = rows[0].id;
  await db.query("UPDATE utilisateur SET role = ? WHERE id = ?", [role, userId]);

  return { id: userId, name, email, role, permissions, statut: 'actif' };
};

const deleteAdminAccount = async (id) => {
  const [result] = await db.query("UPDATE utilisateur SET role = 'user' WHERE id = ?", [id]);
  if (result.affectedRows === 0) throw new Error("Administrateur introuvable");
  return { success: true };
};

// ══════════════════════════════════════════
//  TRAJETS
// ══════════════════════════════════════════

const getTrips = async () => {
  const [rows] = await db.query(`
    SELECT
      t.id,
      t.depart,
      t.destination,
      t.date_trajet,
      t.heure_depart,
      t.prix,
      t.places,
      t.statut,
      t.description,
      COALESCE(t.suspendu, 0) AS suspendu,
      u.id                               AS conducteur_id,
      CONCAT(u.prenom, ' ', u.nom)       AS conducteur_nom,
      ROUND(COALESCE(AVG(e.note), 0), 1) AS conducteur_note,
      COUNT(DISTINCT t2.id)              AS conducteur_trajets,
      t.places - COALESCE(
        SUM(CASE WHEN r.statut = 'accepte' THEN r.nombre_places ELSE 0 END), 0
      )                                  AS places_disponibles,
      COUNT(DISTINCT s.id)               AS nombre_signalements
    FROM trajet t
    JOIN utilisateur u   ON u.id               = t.conducteur_id
    LEFT JOIN evaluation e  ON e.a_utilisateur_id = t.conducteur_id
    LEFT JOIN trajet     t2 ON t2.conducteur_id   = t.conducteur_id
    LEFT JOIN reservation r  ON r.trajet_id        = t.id
    LEFT JOIN signalement s  ON s.trajet_id        = t.id
    GROUP BY t.id, u.id
    ORDER BY t.date_trajet DESC
  `);
  return rows;
};

const suspendTrip = async (id, raison = "") => {
  // Récupérer les infos du trajet et du conducteur
  const [tripRows] = await db.query(
    "SELECT t.id, t.depart, t.destination, t.date_trajet, t.heure_depart, t.suspendu, u.email, u.prenom FROM trajet t JOIN utilisateur u ON u.id = t.conducteur_id WHERE t.id = ?", 
    [id]
  );
  
  if (!tripRows.length) throw new Error("Trajet introuvable");
  
  const trip = tripRows[0];
  const newStatus = trip.suspendu ? 0 : 1;
  const dateSuspension = newStatus ? new Date() : null;
  
  // Mettre à jour la suspension du trajet
  await db.query(
    "UPDATE trajet SET suspendu = ?, raison_suspension = ?, date_suspension = ? WHERE id = ?", 
    [newStatus, newStatus ? raison : null, dateSuspension, id]
  );
  
  // Si suspension activée, annuler toutes les réservations
  if (newStatus === 1) {
    await db.query("UPDATE reservation SET statut = 'annule' WHERE trajet_id = ?", [id]);
  }
  
  return { 
    suspendu: newStatus, 
    email: trip.email,
    prenom: trip.prenom,
    depart: trip.depart,
    destination: trip.destination,
    date_trajet: trip.date_trajet,
    heure_depart: trip.heure_depart,
    raison: raison 
  };
};

const deleteTrip = async (id) => {
  const [result] = await db.query("DELETE FROM trajet WHERE id = ?", [id]);
  if (result.affectedRows === 0) throw new Error("Trajet introuvable");
  return { success: true };
};

const getTripDetail = async (id) => {
  const [trips] = await db.query(`
    SELECT
      t.id, t.depart, t.destination, t.date_trajet, t.heure_depart,
      t.prix, t.places, t.statut, t.description, COALESCE(t.suspendu, 0) AS suspendu,
      u.id                               AS conducteur_id,
      CONCAT(u.prenom, ' ', u.nom)       AS conducteur_nom,
      ROUND(COALESCE(AVG(e.note), 0), 1) AS conducteur_note,
      COUNT(DISTINCT t2.id)              AS conducteur_trajets
    FROM trajet t
    JOIN utilisateur u   ON u.id               = t.conducteur_id
    LEFT JOIN evaluation e  ON e.a_utilisateur_id = t.conducteur_id
    LEFT JOIN trajet     t2 ON t2.conducteur_id   = t.conducteur_id
    WHERE t.id = ?
    GROUP BY t.id, u.id
  `, [id]);

  if (!trips.length) throw new Error("Trajet introuvable");

  const [reservations] = await db.query(`
    SELECT
      r.id, r.statut, r.nombre_places, r.date_creation,
      CONCAT(u.prenom, ' ', u.nom) AS passager_nom,
      u.id                         AS passager_id
    FROM reservation r
    JOIN utilisateur u ON u.id = r.passager_id
    WHERE r.trajet_id = ?
    ORDER BY r.date_creation ASC
  `, [id]);

  return { ...trips[0], reservations };
};

// ══════════════════════════════════════════
//  ÉVALUATIONS
// ══════════════════════════════════════════

const mapType = (dbType) =>
  dbType === "passager_vers_conducteur" ? "passenger_to_driver" : "conductor_to_passenger";

const getReviews = async () => {
  const [rows] = await db.query(`
    SELECT
      e.id,
      e.note                                 AS rating,
      e.commentaire                          AS comment,
      e.type                                 AS type_db,
      e.date_creation                        AS createdAt,
      COALESCE(e.masque, 0) AS masque,
      COALESCE(e.approuve, 1) AS approuve,
      u_from.id                              AS fromUserId,
      CONCAT(u_from.prenom, ' ', u_from.nom) AS fromUserName,
      u_to.id                                AS toUserId,
      CONCAT(u_to.prenom, ' ', u_to.nom)     AS toUserName,
      e.trajet_id                            AS trajetId,
      t.depart,
      t.destination
    FROM evaluation e
    JOIN utilisateur u_from ON u_from.id = e.de_utilisateur_id
    JOIN utilisateur u_to   ON u_to.id   = e.a_utilisateur_id
    LEFT JOIN trajet t      ON t.id      = e.trajet_id
    ORDER BY e.date_creation DESC
  `);

  return rows.map((r) => ({
    id:        r.id,
    rating:    r.rating,
    comment:   r.comment,
    type:      mapType(r.type_db),
    createdAt: r.createdAt,
    hidden:    Boolean(r.masque),
    approved:  Boolean(r.approuve),
    fromUser:  { id: r.fromUserId, name: r.fromUserName },
    toUser:    { id: r.toUserId,   name: r.toUserName   },
    trajet:    r.trajetId
      ? { id: r.trajetId, depart: r.depart, destination: r.destination }
      : null,
  }));
};

const toggleHideReview = async (id) => {
  const [rows] = await db.query("SELECT COALESCE(masque, 0) AS masque FROM evaluation WHERE id = ?", [id]);
  if (!rows.length) throw new Error("Évaluation introuvable");
  const newStatus = rows[0].masque ? 0 : 1;
  await db.query("UPDATE evaluation SET masque = ? WHERE id = ?", [newStatus, id]);
  return { hidden: Boolean(newStatus) };
};

const approveReview = async (id) => {
  const [rows] = await db.query("SELECT id FROM evaluation WHERE id = ?", [id]);
  if (!rows.length) throw new Error("Évaluation introuvable");
  await db.query("UPDATE evaluation SET approuve = 1 WHERE id = ?", [id]);
  return { approved: true };
};

const deleteReview = async (id) => {
  const [result] = await db.query("DELETE FROM evaluation WHERE id = ?", [id]);
  if (result.affectedRows === 0) throw new Error("Évaluation introuvable");
  return { success: true };
};

// ══════════════════════════════════════════
//  SIGNALEMENTS
// ══════════════════════════════════════════

const mapReportStatus  = (s) => ({ en_attente: "pending", revise: "reviewed", resolu: "resolved" }[s] ?? "pending");
const mapReportType    = (t) => ({ trajet: "trip", conducteur: "driver", passager: "passenger" }[t] ?? "trip");
const mapReportStatusToDB = (s) => ({ pending: "en_attente", reviewed: "revise", resolved: "resolu" }[s] ?? "en_attente");

const getReports = async () => {
  const [rows] = await db.query(`
    SELECT
      s.id,
      s.raison                               AS reason,
      s.description,
      s.type,
      s.statut,
      s.date_creation                        AS createdAt,
      s.trajet_id                            AS trajetId,
      t.depart,
      t.destination,
      u_from.id                              AS fromUserId,
      CONCAT(u_from.prenom, ' ', u_from.nom) AS fromUserName,
      u_to.id                                AS toUserId,
      CONCAT(u_to.prenom, ' ', u_to.nom)     AS toUserName
    FROM signalement s
    JOIN utilisateur u_from    ON u_from.id = s.de_utilisateur_id
    LEFT JOIN utilisateur u_to ON u_to.id   = s.a_utilisateur_id
    LEFT JOIN trajet t         ON t.id      = s.trajet_id
    ORDER BY s.date_creation DESC
  `);

  return rows.map((r) => ({
    id:          r.id,
    reason:      r.reason,
    description: r.description ?? "",
    type:        mapReportType(r.type),
    status:      mapReportStatus(r.statut),
    createdAt:   r.createdAt,
    trajet:      r.trajetId ? { id: r.trajetId, depart: r.depart, destination: r.destination } : null,
    fromUser:    { id: r.fromUserId, name: r.fromUserName },
    toUser:      r.toUserId ? { id: r.toUserId, name: r.toUserName } : null,
  }));
};

const updateReportStatus = async (id, status) => {
  const [rows] = await db.query("SELECT id FROM signalement WHERE id = ?", [id]);
  if (!rows.length) throw new Error("Signalement introuvable");
  await db.query("UPDATE signalement SET statut = ? WHERE id = ?", [mapReportStatusToDB(status), id]);
  return { status };
};

const deleteReport = async (id) => {
  const [result] = await db.query("DELETE FROM signalement WHERE id = ?", [id]);
  if (result.affectedRows === 0) throw new Error("Signalement introuvable");
  return { success: true };
};

// ══════════════════════════════════════════
//  DASHBOARD
// ══════════════════════════════════════════
const getDashboardStats = async () => {
  // ── 1. Cartes globales (Sans le Revenu) ──────────────────────────────────
  const [[usersRow]]   = await db.query("SELECT COUNT(*) AS count FROM utilisateur");
  const [[tripsRow]]   = await db.query("SELECT COUNT(*) AS count FROM trajet");
  const [[resRow]]     = await db.query("SELECT COUNT(*) AS count FROM reservation");
  const [[revRow]]     = await db.query("SELECT COUNT(*) AS count FROM evaluation");
  const [[pendingRow]] = await db.query("SELECT COUNT(*) AS count FROM signalement WHERE statut = 'en_attente'");

  // ── 2. Répartition des statuts de trajets ──────────────────────
  const [rawStatus] = await db.query("SELECT statut, COUNT(*) AS value FROM trajet GROUP BY statut");
  const statusLabelMap = {
    active:  { label: "Actifs",   color: "hsl(142, 76%, 36%)" },
    complet: { label: "Complets", color: "hsl(220, 100%, 50%)" },
    annule:  { label: "Annulés",  color: "hsl(0, 84%, 60%)"   },
    termine: { label: "Terminés", color: "hsl(220, 10%, 46%)" },
  };
  const tripStatus = rawStatus.map((r) => ({
    name:  statusLabelMap[r.statut]?.label ?? r.statut,
    value: r.value,
    color: statusLabelMap[r.statut]?.color ?? "hsl(0,0%,50%)",
  }));

  // ── 3. Routes populaires ────────────────────────────────────────────────────
  const [popularRoutes] = await db.query(`
    SELECT CONCAT(depart, ' → ', destination) AS route, COUNT(*) AS count
    FROM trajet
    GROUP BY depart, destination
    ORDER BY count DESC
    LIMIT 5
  `);

  // ── 4. Alertes (utilisateurs les plus signalés) ─────────────────────────────
  const [alerts] = await db.query(`
    SELECT CONCAT(u.prenom, ' ', u.nom) AS name, COUNT(s.id) AS count
    FROM signalement s
    JOIN utilisateur u ON s.a_utilisateur_id = u.id
    GROUP BY u.id
    HAVING count >= 1
    ORDER BY count DESC
    LIMIT 5
  `);

  // ── 5. Données temporelles (Inscriptions et Trajets) ──────────────────────
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - (5 - i));
    return {
      label: d.toLocaleDateString("fr-FR", { month: "short" }),
      key:   `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`,
    };
  });

  const [rawTripsPerMonth] = await db.query("SELECT DATE_FORMAT(date_trajet, '%Y-%m') AS month_key, COUNT(*) AS count FROM trajet GROUP BY month_key");
  const [rawUsersPerMonth] = await db.query("SELECT DATE_FORMAT(date_inscription, '%Y-%m') AS month_key, COUNT(*) AS count FROM utilisateur WHERE YEAR(date_inscription) > 1970 GROUP BY month_key");

  const tripsIdx = Object.fromEntries(rawTripsPerMonth.map(r => [r.month_key, r.count]));
  const usersIdx = Object.fromEntries(rawUsersPerMonth.map(r => [r.month_key, r.count]));

  const tripsPerMonth = months.map(m => ({ month: m.label, trajets: tripsIdx[m.key] ?? 0 }));
  const usersPerMonth = months.map(m => ({ month: m.label, inscrits: usersIdx[m.key] ?? 0 }));

  // ── 6. Activité récente ──────────────────────────────────────────────────
  const [recentReports] = await db.query(`
    SELECT s.id, s.raison, s.statut, s.date_creation, CONCAT(u.prenom, ' ', u.nom) AS fromUserName
    FROM signalement s JOIN utilisateur u ON u.id = s.de_utilisateur_id
    ORDER BY s.date_creation DESC LIMIT 5
  `);

  return {
    global: {
      users: usersRow.count,
      trips: tripsRow.count,
      reservations: resRow.count,
      reviews: revRow.count,
      reports: pendingRow.count,
      estimatedRevenue: 0 // On renvoie 0 pour ne pas casser le frontend
    },
    tripStatus,
    popularRoutes,
    alerts,
    tripsPerMonth,
    usersPerMonth,
    recentActivity: {
      reports: recentReports.map(r => ({
        id: r.id, reason: r.raison, status: r.statut, createdAt: r.date_creation, fromUser: { name: r.fromUserName }
      })),
      trips: [] // Optionnel : remplir si besoin
    }
  };
};

module.exports = {
  getUsers, suspendUser, deleteUser,
  getAdmins, createAdmin, deleteAdminAccount,
  getTrips, suspendTrip, deleteTrip, getTripDetail,
  getReviews, toggleHideReview, approveReview, deleteReview,
  getReports, updateReportStatus, deleteReport,
  getDashboardStats,
};


