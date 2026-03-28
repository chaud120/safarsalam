import { API_BASE_URL } from "@/config";

const BASE_URL = `${API_BASE_URL}/trips`;

interface TripData {
  conducteur_id: string;
  depart: string;
  destination: string;
  date_trajet: string;
  heure_depart: string;
  prix: number;
  places: number;
  description?: string;
  preferences: {
    pets: boolean;
    smoking: boolean;
    music: boolean;
    maxBack: boolean;
  };
}
// Récupérer les suggestions de prix basées sur des trajets réels
export const obtenirSuggestionsPrix = async (depart: string, destination: string) => {
  const params = new URLSearchParams({ depart, destination });
  const res = await fetch(`${BASE_URL}/price-suggestions?${params.toString()}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" }
  });
  if (!res.ok) throw new Error("Erreur lors de la récupération des suggestions");
  return res.json();
};

// Publier un trajet
export const publierTrajet = async (data: TripData) => {
  const res = await fetch(`${BASE_URL}/publish`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
};

// Récupérer les trajets que j'ai publiés (Conducteur)
export const getMesTrajetsConducteur = async (userId: string) => {
  const res = await fetch(`${BASE_URL}/user/${userId}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" }
  });
  if (!res.ok) throw new Error("Erreur lors de la récupération des trajets publiés");
  return res.json();
};

// Récupérer les trajets que j'ai réservés (Passager)
export const getMesReservationsPassager = async (userId: string) => {
  // On pointe vers l'API de réservations (vérifie que ton backend écoute sur ce port)
  const res = await fetch(`${API_BASE_URL}/reservations/user/${userId}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" }
  });
  if (!res.ok) throw new Error("Erreur lors de la récupération des réservations");
  return res.json();
};

// Récupérer un trajet spécifique par son ID
export const getTrajetById = async (id: string) => {
  const response = await fetch(`${BASE_URL}/${id}`);
  if (!response.ok) throw new Error("Erreur lors de la récupération du trajet");
  return response.json();
};

// Rechercher des trajets
export const rechercherTrajets = async (from: string, to: string, date: string, seats: string) => {
  const params = new URLSearchParams({ from, to, date, seats });
  const res = await fetch(`${BASE_URL}/search?${params.toString()}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" }
  });
  if (!res.ok) throw new Error("Erreur réseau");
  return res.json(); 
};

// --- NOUVEAUTÉ : Mise à jour GPS (SafarSalam Live) ---
// Utilise les colonnes latitude_actuelle et longitude_actuelle
export const updateMaPosition = async (tripId: string, lat: number, lon: number) => {
  const res = await fetch(`${BASE_URL}/${tripId}/location`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ latitude: lat, longitude: lon }),
  });
  if (!res.ok) throw new Error("Erreur lors de la mise à jour GPS");
  return res.json();
};

// Modifier un trajet (Prix, places, heure ou STATUT)
export const modifierTrajet = async (tripId: string, data: { prix?: number; places?: number; heure_depart?: string; statut?: string }) => {
  const res = await fetch(`${BASE_URL}/${tripId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error("Erreur lors de la modification");
  return res.json();
};

// Supprimer (Annuler) un trajet définitivement
export const annulerTrajet = async (tripId: string, reason?: string) => {
  const res = await fetch(`${BASE_URL}/${tripId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ reason }),
  });
  if (!res.ok) throw new Error("Erreur lors de la suppression");
  return res.json();
};