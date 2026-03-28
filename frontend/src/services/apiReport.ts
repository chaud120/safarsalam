import { API_BASE_URL } from "@/config";

const BASE_URL = `${API_BASE_URL}/reports`;

interface ReportData {
  trajet_id?: string;
  de_utilisateur_id: string;
  a_utilisateur_id?: string;
  type: 'trajet' | 'conducteur' | 'passager';
  raison: string;
  description: string;
}

// Envoyer un signalement
export const envoyerSignalement = async (data: ReportData) => {
  const res = await fetch(`${BASE_URL}/submit`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  
  if (!res.ok) throw new Error("Erreur lors de l'envoi du signalement");
  return res.json();
};