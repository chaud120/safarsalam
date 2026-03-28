import { API_BASE_URL } from "@/config";

const BASE_URL = `${API_BASE_URL}/admin`;

// ══════════════════════════════════════════
//  Fonction utilitaire d'authentification
// ══════════════════════════════════════════

const getToken = () =>
  localStorage.getItem("token") ??
  localStorage.getItem("authToken") ??
  localStorage.getItem("jwt") ??
  "";

const getAuthHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}`,
});

// ══════════════════════════════════════════
//  UTILISATEURS
// ══════════════════════════════════════════

export const fetchAdminUsers = async () => {
  const res = await fetch(`${BASE_URL}/users`, { headers: getAuthHeaders() });
  return res.json();
};

export const suspendAdminUser = async (id: string, raison?: string) => {
  const res = await fetch(`${BASE_URL}/users/${id}/suspend`, { 
    method: "PUT", 
    headers: getAuthHeaders(),
    body: JSON.stringify({ raison: raison || "" })
  });
  return res.json();
};

export const deleteAdminUser = async (id: string) => {
  const res = await fetch(`${BASE_URL}/users/${id}`, { method: "DELETE", headers: getAuthHeaders() });
  return res.json();
};

// ══════════════════════════════════════════
//  TRAJETS
// ══════════════════════════════════════════

export const fetchAdminTrips = async () => {
  const res = await fetch(`${BASE_URL}/trips`, { headers: getAuthHeaders() });
  return res.json();
};

export const fetchAdminTripDetail = async (id: string) => {
  const res = await fetch(`${BASE_URL}/trips/${id}`, { headers: getAuthHeaders() });
  return res.json();
};

export const suspendAdminTrip = async (id: string, raison?: string) => {
  const res = await fetch(`${BASE_URL}/trips/${id}/suspend`, { 
    method: "PUT", 
    headers: getAuthHeaders(),
    body: JSON.stringify({ raison: raison || "" })
  });
  return res.json();
};

export const deleteAdminTrip = async (id: string) => {
  const res = await fetch(`${BASE_URL}/trips/${id}`, { method: "DELETE", headers: getAuthHeaders() });
  return res.json();
};

// ══════════════════════════════════════════
//  ÉVALUATIONS
// ══════════════════════════════════════════

export const fetchAdminReviews = async () => {
  const res = await fetch(`${BASE_URL}/reviews`, { headers: getAuthHeaders() });
  return res.json();
};

export const hideAdminReview = async (id: string) => {
  const res = await fetch(`${BASE_URL}/reviews/${id}/hide`, { method: "PUT", headers: getAuthHeaders() });
  return res.json();
};

export const approveAdminReview = async (id: string) => {
  const res = await fetch(`${BASE_URL}/reviews/${id}/approve`, { method: "PUT", headers: getAuthHeaders() });
  return res.json();
};

export const deleteAdminReview = async (id: string) => {
  const res = await fetch(`${BASE_URL}/reviews/${id}`, { method: "DELETE", headers: getAuthHeaders() });
  return res.json();
};

// ══════════════════════════════════════════
//  SIGNALEMENTS
// ══════════════════════════════════════════

export const fetchAdminReports = async () => {
  const res = await fetch(`${BASE_URL}/reports`, { headers: getAuthHeaders() });
  return res.json();
};

export const updateAdminReportStatus = async (id: string, status: string) => {
  const res = await fetch(`${BASE_URL}/reports/${id}/status`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify({ status }),
  });
  return res.json();
};

export const deleteAdminReport = async (id: string) => {
  const res = await fetch(`${BASE_URL}/reports/${id}`, { method: "DELETE", headers: getAuthHeaders() });
  return res.json();
};

// ══════════════════════════════════════════
//  DASHBOARD
// ══════════════════════════════════════════

export const fetchAdminDashboardStats = async () => {
  const res = await fetch(`${BASE_URL}/dashboard-stats`, { headers: getAuthHeaders() });
  return res.json();
};

// ══════════════════════════════════════════
//  PARAMÈTRES (ADMINISTRATEURS)
// ══════════════════════════════════════════

/**
 * Récupère la liste des administrateurs
 */
export const fetchAdminSettings = async () => {
  const res = await fetch(`${BASE_URL}/settings/admins`, {
    headers: getAuthHeaders(),
  });
  return res.json();
};

/**
 * Ajoute un nouvel administrateur
 */
export const createAdmin = async (adminData: { 
  name: string; 
  email: string; 
  role: string; 
  permissions: string[] 
}) => {
  const res = await fetch(`${BASE_URL}/settings/admins`, {
    method: "POST",
    headers: getAuthHeaders(),
    body: JSON.stringify(adminData),
  });
  return res.json();
};

/**
 * Supprime (révoque) un administrateur
 */
export const deleteAdminAccount = async (id: string) => {
  const res = await fetch(`${BASE_URL}/settings/admins/${id}`, {
    method: "DELETE",
    headers: getAuthHeaders(),
  });
  return res.json();
};

// Maintenance mode
export const fetchMaintenanceStatus = async () => {
  const res = await fetch(`${BASE_URL}/settings/maintenance`, { headers: getAuthHeaders() });
  return res.json();
};

export const setMaintenanceStatus = async (maintenance: boolean) => {
  const res = await fetch(`${BASE_URL}/settings/maintenance`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify({ maintenance }),
  });
  return res.json();
};

export const fetchSystemSettings = async () => {
  const res = await fetch(`${BASE_URL}/settings/system`, { headers: getAuthHeaders() });
  return res.json();
};

export const updateSystemSettings = async (settings: {
  registrationEnabled?: boolean;
  maxPassengers?: number;
  minRating?: number;
  emailNotifications?: boolean;
  pushNotifications?: boolean;
  tripReminders?: boolean;
  reviewNotifications?: boolean;
}) => {
  const res = await fetch(`${BASE_URL}/settings/system`, {
    method: "PUT",
    headers: getAuthHeaders(),
    body: JSON.stringify(settings),
  });
  return res.json();
};
