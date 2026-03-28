const adminService = require("../services/adminService");
const emailService = require("../services/emailService");

// ══════════════════════════════════════════
//  UTILISATEURS
// ══════════════════════════════════════════

const getUsers = async (req, res) => {
  try {
    const users = await adminService.getUsers();
    res.json({ success: true, data: users });
  } catch (err) {
    console.error("getUsers error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const maintenanceConfig = require('../config/maintenance');
const systemSettings = require('../config/systemSettings');

const getAdmins = async (req, res) => {
  try {
    const admins = await adminService.getAdmins();
    res.json({ success: true, data: admins });
  } catch (err) {
    console.error("getAdmins error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const getMaintenance = (req, res) => {
  try {
    res.json({ success: true, maintenance: maintenanceConfig.isMaintenanceEnabled() });
  } catch (err) {
    console.error("getMaintenance error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const setMaintenance = (req, res) => {
  try {
    const { maintenance } = req.body;
    if (typeof maintenance !== 'boolean') {
      return res.status(400).json({ success: false, message: 'Valeur de maintenance invalide (booléen requis)' });
    }
    const active = maintenanceConfig.setMaintenanceMode(maintenance);
    systemSettings.updateSettings({ maintenanceMode: active });
    res.json({ success: true, maintenance: active });
  } catch (err) {
    console.error("setMaintenance error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const getSystemSettings = (req, res) => {
  try {
    const settings = systemSettings.getSettings();
    res.json({ success: true, settings });
  } catch (err) {
    console.error("getSystemSettings error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateSystemSettings = (req, res) => {
  try {
    const {
      maintenanceMode,
      registrationEnabled,
      maxPassengers,
      minRating,
      emailNotifications,
      pushNotifications,
      tripReminders,
      reviewNotifications,
    } = req.body;

    if (typeof maintenanceMode === 'boolean') {
      maintenanceConfig.setMaintenanceMode(maintenanceMode);
    }

    const updated = systemSettings.updateSettings({
      maintenanceMode,
      registrationEnabled,
      maxPassengers,
      minRating,
      emailNotifications,
      pushNotifications,
      tripReminders,
      reviewNotifications,
    });

    res.json({ success: true, settings: updated });
  } catch (err) {
    console.error("updateSystemSettings error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const createAdmin = async (req, res) => {
  try {
    const { name, email, role, permissions } = req.body;
    if (!name || !email || !role) {
      return res.status(400).json({ success: false, message: "Données d'administrateur manquantes" });
    }
    const admin = await adminService.createAdmin({ name, email, role, permissions });
    res.json({ success: true, data: admin });
  } catch (err) {
    console.error("createAdmin error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const deleteAdminAccount = async (req, res) => {
  try {
    const id = req.params.id;
    await adminService.deleteAdminAccount(id);
    res.json({ success: true });
  } catch (err) {
    console.error("deleteAdminAccount error:", err);
    const status = err.message === "Administrateur introuvable" ? 404 : 500;
    res.status(status).json({ success: false, message: err.message });
  }
};


const suspendUser = async (req, res) => {
  try {
    const { raison } = req.body;
    const result = await adminService.suspendUser(req.params.id, raison);
    
    // Envoyer email de notification si suspension activée
    if (result.suspendu === 1) {
      try {
        await emailService.envoyerEmailSuspensionUtilisateur(
          result.email,
          result.prenom,
          raison || "Violation des conditions d'utilisation"
        );
      } catch (emailErr) {
        console.warn(`Erreur lors de l'envoi d'email: ${emailErr.message}`);
      }
    }
    
    res.json({ success: true, data: result });
  } catch (err) {
    console.error("suspendUser error:", err);
    const status = err.message === "Utilisateur introuvable" ? 404 : 500;
    res.status(status).json({ success: false, message: err.message });
  }
};

const deleteUser = async (req, res) => {
  try {
    await adminService.deleteUser(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error("deleteUser error:", err);
    const status = err.message === "Utilisateur introuvable" ? 404 : 500;
    res.status(status).json({ success: false, message: err.message });
  }
};

// ══════════════════════════════════════════
//  TRAJETS
// ══════════════════════════════════════════

const getTrips = async (req, res) => {
  try {
    const trips = await adminService.getTrips();
    res.json({ success: true, data: trips });
  } catch (err) {
    console.error("getTrips error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const suspendTrip = async (req, res) => {
  try {
    const { raison } = req.body;
    const result = await adminService.suspendTrip(req.params.id, raison);
    
    // Envoyer email de notification si suspension activée
    if (result.suspendu === 1) {
      try {
        await emailService.envoyerEmailSuspensionTrajet(
          result.email,
          result.prenom,
          {
            depart: result.depart,
            destination: result.destination,
            date_trajet: result.date_trajet,
            heure_depart: result.heure_depart
          },
          raison || "Violation des conditions d'utilisation"
        );
      } catch (emailErr) {
        console.warn(`Erreur lors de l'envoi d'email: ${emailErr.message}`);
      }
    }
    
    res.json({ success: true, data: result });
  } catch (err) {
    console.error("suspendTrip error:", err);
    const status = err.message === "Trajet introuvable" ? 404 : 500;
    res.status(status).json({ success: false, message: err.message });
  }
};

const deleteTrip = async (req, res) => {
  try {
    await adminService.deleteTrip(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error("deleteTrip error:", err);
    const status = err.message === "Trajet introuvable" ? 404 : 500;
    res.status(status).json({ success: false, message: err.message });
  }
};

const getTripDetail = async (req, res) => {
  try {
    const trip = await adminService.getTripDetail(req.params.id);
    res.json({ success: true, data: trip });
  } catch (err) {
    console.error("getTripDetail error:", err);
    const status = err.message === "Trajet introuvable" ? 404 : 500;
    res.status(status).json({ success: false, message: err.message });
  }
};


// ══════════════════════════════════════════
//  ÉVALUATIONS
// ══════════════════════════════════════════

const getReviews = async (req, res) => {
  try {
    const reviews = await adminService.getReviews();
    res.json({ success: true, data: reviews });
  } catch (err) {
    console.error("getReviews error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const toggleHideReview = async (req, res) => {
  try {
    const result = await adminService.toggleHideReview(req.params.id);
    res.json({ success: true, data: result });
  } catch (err) {
    console.error("toggleHideReview error:", err);
    const status = err.message === "Évaluation introuvable" ? 404 : 500;
    res.status(status).json({ success: false, message: err.message });
  }
};

const approveReview = async (req, res) => {
  try {
    const result = await adminService.approveReview(req.params.id);
    res.json({ success: true, data: result });
  } catch (err) {
    console.error("approveReview error:", err);
    const status = err.message === "Évaluation introuvable" ? 404 : 500;
    res.status(status).json({ success: false, message: err.message });
  }
};

const deleteReview = async (req, res) => {
  try {
    await adminService.deleteReview(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error("deleteReview error:", err);
    const status = err.message === "Évaluation introuvable" ? 404 : 500;
    res.status(status).json({ success: false, message: err.message });
  }
};



// --- SIGNALEMENTS ---

const getReports = async (req, res) => {
  try {
    const reports = await adminService.getReports();
    res.json({ success: true, data: reports });
  } catch (err) {
    console.error("getReports error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

const updateReportStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!["pending", "reviewed", "resolved"].includes(status)) {
      return res.status(400).json({ success: false, message: "Statut invalide" });
    }
    const result = await adminService.updateReportStatus(req.params.id, status);
    res.json({ success: true, data: result });
  } catch (err) {
    console.error("updateReportStatus error:", err);
    const code = err.message === "Signalement introuvable" ? 404 : 500;
    res.status(code).json({ success: false, message: err.message });
  }
};

const deleteReport = async (req, res) => {
  try {
    await adminService.deleteReport(req.params.id);
    res.json({ success: true });
  } catch (err) {
    console.error("deleteReport error:", err);
    const code = err.message === "Signalement introuvable" ? 404 : 500;
    res.status(code).json({ success: false, message: err.message });
  }
};

// adminController.js

const getDashboard = async (req, res) => {
  try {
    const stats = await adminService.getDashboardStats();
    res.json({ success: true, data: stats });
  } catch (err) {
    console.error("Dashboard error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};

module.exports = {
  getUsers,
  suspendUser,
  deleteUser,
  getAdmins,
  createAdmin,
  deleteAdminAccount,
  getMaintenance,
  setMaintenance,
  getSystemSettings,
  updateSystemSettings,
  getTrips,
  suspendTrip,
  deleteTrip,
  getTripDetail,
  getReviews,
  toggleHideReview,
  approveReview,
  deleteReview,
  getReports,
  updateReportStatus,
  deleteReport,
  getDashboard,
};
