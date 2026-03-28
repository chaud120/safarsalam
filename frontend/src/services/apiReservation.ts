import { API_BASE_URL } from "@/config";
const API_URL = `${API_BASE_URL}/reservations`;

/**
 * PASSAGER : Envoyer une demande de réservation
 */
export const confirmReservation = async (reservationData: {
  trajet_id: string;
  passager_id: string;
  message_passager: string;
  places_reservees: number;
}) => {
  const response = await fetch(`${API_URL}/create`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(reservationData),
  });
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error || "Échec de la réservation");
  }
  return response.json();
};

/**
 * PASSAGER : Récupérer mes réservations avec détails du trajet
 * Appelée depuis MyTrips.tsx onglet "Passager"
 */
export const getMesReservationsPassager = async (userId: string) => {
  const response = await fetch(`${API_URL}/user/${userId}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || "Impossible de récupérer vos réservations");
  }
  return response.json();
};

/**
 * CONDUCTEUR : Récupérer toutes les demandes reçues
 */
export const fetchDriverReservations = async (conducteurId: string) => {
  const response = await fetch(`${API_URL}/conducteur/${conducteurId}`);
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error || "Impossible de récupérer les réservations");
  }
  return response.json();
};

/**
 * CONDUCTEUR : Accepter ou Refuser une réservation
 */
export const updateReservationStatus = async (
  reservationId: string,
  statut: "accepte" | "refuse",
  motif?: string
) => {
  const response = await fetch(`${API_URL}/statut/${reservationId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ nouveau_statut: statut, motif }),
  });
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.error || "Échec de la mise à jour du statut");
  }
  return response.json();
};