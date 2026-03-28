const express = require("express");
const router = express.Router();
const adminController = require("../controllers/adminController");
const adminMiddleware = require("../middleware/adminMiddleware");

// Appliquer le middleware d'authentification administrateur à toutes les routes
router.use(adminMiddleware);

router.get("/users", adminController.getUsers);
router.put("/users/:id/suspend", adminController.suspendUser);
router.delete("/users/:id", adminController.deleteUser);

router.get("/trips", adminController.getTrips);
router.get("/trips/:id", adminController.getTripDetail);
router.put("/trips/:id/suspend", adminController.suspendTrip);
router.delete("/trips/:id", adminController.deleteTrip);

router.get("/reviews", adminController.getReviews);
router.put("/reviews/:id/hide", adminController.toggleHideReview);
router.put("/reviews/:id/approve", adminController.approveReview);
router.delete("/reviews/:id", adminController.deleteReview);

router.get("/reports", adminController.getReports);
router.put("/reports/:id/status", adminController.updateReportStatus);
router.delete("/reports/:id", adminController.deleteReport);

// Alias for dashboard route
router.get("/settings/admins", adminController.getAdmins);
router.post("/settings/admins", adminController.createAdmin);
router.delete("/settings/admins/:id", adminController.deleteAdminAccount);

// Paramètres de maintenance
router.get("/settings/maintenance", adminController.getMaintenance);
router.put("/settings/maintenance", adminController.setMaintenance);

// Paramètres système (inclut notifications, inscriptions, limites)
router.get("/settings/system", adminController.getSystemSettings);
router.put("/settings/system", adminController.updateSystemSettings);

router.get("/dashboard", adminController.getDashboard);
router.get("/dashboard-stats", adminController.getDashboard);

module.exports = router;