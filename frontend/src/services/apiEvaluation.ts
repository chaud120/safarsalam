import { API_BASE_URL } from "@/config";

const API_URL = `${API_BASE_URL}/evaluations`;

/**
 * Créer une évaluation
 */
export const createEvaluation = async (evaluationData: {
  trajet_id: string;
  de_utilisateur_id: string;
  a_utilisateur_id: string;
  note: number;
  commentaire?: string;
}) => {
  const response = await fetch(`${API_URL}/create`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(evaluationData),
  });
  if (!response.ok) {
    const err = await response.json();
    throw new Error(err.message || "Échec de la création de l'évaluation");
  }
  return response.json();
};

/**
 * Récupérer les évaluations reçues par un utilisateur
 */
export const getEvaluationsForUser = async (userId: string) => {
  const response = await fetch(`${API_URL}/user/${userId}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || "Impossible de récupérer les évaluations");
  }
  return response.json();
};

/**
 * Récupérer les évaluations laissées par un utilisateur
 */
export const getEvaluationsFromUser = async (userId: string) => {
  const response = await fetch(`${API_URL}/from-user/${userId}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || "Impossible de récupérer les évaluations");
  }
  return response.json();
};

/**
 * Récupérer les évaluations d'un trajet
 */
export const getEvaluationsForTrip = async (tripId: string) => {
  const response = await fetch(`${API_URL}/trip/${tripId}`, {
    method: "GET",
    headers: { "Content-Type": "application/json" },
  });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.message || "Impossible de récupérer les évaluations");
  }
  return response.json();
};
