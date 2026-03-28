import { API_BASE_URL } from "@/config";

const API_URL = `${API_BASE_URL}/paiements`;

/**
 * PASSAGER : Annuler une réservation et obtenir un remboursement
 */
export const rembourserReservation = async (reservationId: string) => {
  const response = await fetch(`${API_URL}/rembourser`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reservation_id: reservationId }),
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || "Impossible d'annuler la réservation");
  }
  return response.json();
};
