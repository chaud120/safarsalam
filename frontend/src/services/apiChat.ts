import { API_BASE_URL } from "@/config";

const BASE_URL = `${API_BASE_URL}/messages`;

/**
 * Récupère l'ID de l'utilisateur avec une sécurité accrue
 */
const getMonId = (): string | null => {
  const userStr = localStorage.getItem("user");
  if (!userStr) return null;
  try {
    const user = JSON.parse(userStr);
    // On vérifie 'id' mais aussi 'userId' au cas où le format change
    const id = user.id || user.userId;
    return id ? String(id) : null;
  } catch (e) {
    console.error("Erreur lecture user localstorage", e);
    return null;
  }
};

export interface MessageData {
  id?: string;
  trajet_id: string;
  expediteur_id: string;
  destinataire_id: string;
  contenu: string | null;
  image?: string | null;
  date_envoi?: string;
  lu?: number;
  interlocuteur_nom?: string;
  interlocuteur_prenom?: string;
  interlocuteur_avatar?: string;
  depart?: string;
  destination?: string;
}

/**
 * Envoyer un message
 */
export const envoyerMessage = async (trajet_id: string, destinataire_id: string, contenu: string, image?: string) => {
  const monId = getMonId();
  if (!monId) throw new Error("Session expirée. Veuillez vous reconnecter.");

  const res = await fetch(`${BASE_URL}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      trajet_id,
      destinataire_id,
      contenu,
      expediteur_id: monId,
      image: image || null
    }),
  });

  if (!res.ok) {
    const errorData = await res.json();
    throw new Error(errorData.error || "Erreur lors de l'envoi du message");
  }

  return res.json();
};

/**
 * Upload d'une image pour le chat
 */
export const uploadChatImage = async (file: File): Promise<{ success: boolean; imageUrl?: string; error?: string }> => {
  const formData = new FormData();
  formData.append('image', file);

  try {
    const res = await fetch(`${BASE_URL}/upload-image`, {
      method: "POST",
      body: formData,
    });

    const data = await res.json();

    if (!res.ok) {
      return { success: false, error: data.error || "Erreur lors de l'upload" };
    }

    return { success: true, imageUrl: data.imageUrl };
  } catch (error) {
    console.error("Erreur upload image chat:", error);
    return { success: false, error: "Erreur réseau lors de l'upload" };
  }
};

/**
 * Récupérer l'historique d'une conversation
 */
export const getConversation = async (trajet_id: string, interlocuteur_id: string) => {
  const monId = getMonId();
  if (!monId) throw new Error("Session expirée.");

  // Le backend utilise req.query.mon_id ici aussi
  const res = await fetch(`${BASE_URL}/${trajet_id}/${interlocuteur_id}?mon_id=${monId}`);

  if (!res.ok) throw new Error("Impossible de charger les messages");
  return res.json() as Promise<MessageData[]>;
};

/**
 * Récupérer l'Inbox (Liste des discussions)
 */
export const getListeDiscussions = async () => {
  const monId = getMonId();
  
  if (!monId) {
    console.warn("getListeDiscussions: monId est manquant");
    throw new Error("Session expirée.");
  }

  // CORRECTION : On utilise mon_id au lieu de userId pour correspondre au backend
  const res = await fetch(`${BASE_URL}/me/list?mon_id=${monId}`);

  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    // Le backend renvoie "ID utilisateur (mon_id) manquant" si la clé n'est pas bonne
    throw new Error(errorData.error || "Impossible de charger vos discussions");
  }
  
  return res.json() as Promise<MessageData[]>;
};