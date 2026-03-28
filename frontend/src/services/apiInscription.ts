// src/services/apiInscription.ts
import { API_BASE_URL } from "@/config";

const BASE_URL = `${API_BASE_URL}/inscription`;

interface InscriptionData {
  email: string;
  mot_de_passe: string;
  telephone: string;
  prenom?: string;
  nom?: string;
  date_naissance?: string;
  genre?: string;
}

export const verifierEmail = async (email: string) => {
  const res = await fetch(`${BASE_URL}/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  return res.json();
};

export const verifierMotDePasse = async (mot_de_passe: string) => {
  const res = await fetch(`${BASE_URL}/mot-de-passe`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ mot_de_passe }),
  });
  return res.json();
};

export const verifierTelephone = async (telephone: string) => {
  const res = await fetch(`${BASE_URL}/telephone`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ telephone }),
  });
  return res.json();
};

export const finaliserInscription = async (data: InscriptionData) => {
  const res = await fetch(`${BASE_URL}/finaliser`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  return res.json();
};

export const confirmerEmailApi = async (token: string) => {
  const res = await fetch(`${BASE_URL}/confirm?token=${token}`, {
    method: "GET",
  });
  return res.json();
};

export const renvoyerEmailConfirmationApi = async (email: string) => {
  const res = await fetch(`${BASE_URL}/resend-confirmation`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  return res.json();
};