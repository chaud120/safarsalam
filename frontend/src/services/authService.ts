// frontend/src/services/authService.ts
import { API_BASE_URL } from "@/config";

const BASE_URL = `${API_BASE_URL}/auth`;

export const loginUser = async (credentials: { email: string; password: any }) => {
  const response = await fetch(`${BASE_URL}/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(credentials),
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.erreur || "Erreur de connexion");
  }

  return data;
};

// 1. Envoyer l'email de demande
export const forgotPasswordApi = async (email: string) => {
  const response = await fetch(`${BASE_URL}/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email }),
  });
  return response.json();
};

// 2. Envoyer le nouveau mot de passe avec le token
export const resetPasswordApi = async (token: string, password: string) => {
  const response = await fetch(`${BASE_URL}/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ token, password }),
  });
  return response.json();
};