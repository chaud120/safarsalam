import { API_BASE_URL } from "@/config";
const BASE_URL = `${API_BASE_URL}/users`;

// Ta fonction existante
export const uploadAvatar = async (userId: string, file: File) => {
  const formData = new FormData();
  formData.append('avatar', file);
  formData.append('userId', userId);

  const res = await fetch(`${BASE_URL}/upload-avatar`, {
    method: "POST",
    body: formData,
  });
  return res.json();
};

/**
 * NOUVELLE FONCTION : Récupérer le profil complet d'un conducteur
 * @param id L'identifiant UUID du conducteur
 */
export const getDriverProfile = async (id: string) => {
  const res = await fetch(`${BASE_URL}/profile/${id}`, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
    },
  });
  
  if (!res.ok) {
    throw new Error("Erreur lors de la récupération du profil");
  }
  
  return res.json();
};