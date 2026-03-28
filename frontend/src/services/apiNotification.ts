import { API_BASE_URL } from "@/config";
const API_URL = `${API_BASE_URL}/notifications`;

export const fetchUserNotifications = async (userId: string) => {
  const response = await fetch(`${API_URL}/${userId}`);
  if (!response.ok) throw new Error("Erreur réseau");
  return response.json();
};

export const markNotificationAsRead = async (id: string) => {
  await fetch(`${API_URL}/read/${id}`, { method: "PUT" });
};

export const markAllNotificationsAsRead = async (userId: string) => {
  await fetch(`${API_URL}/read-all/${userId}`, { method: "PUT" });
};