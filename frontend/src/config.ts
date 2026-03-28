
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";
export const BACKEND_URL = import.meta.env.VITE_BACKEND_URL || "";

// ✅ Fonction pour construire les URLs des assets statiques (uploads, images, etc.)
// Le backend sert les uploads à /uploads/** (pas /api/uploads/**)
export const getAssetUrl = (assetPath: string): string => {
  if (!assetPath) return "";
  // Si le chemin commence déjà par http ou https, retourner tel quel
  if (assetPath.startsWith("http")) return assetPath;
  // Si BACKEND_URL est défini, utiliser pour les assets
  if (BACKEND_URL && !assetPath.startsWith("/")) {
    return `${BACKEND_URL}/${assetPath}`;
  }
  // Si c'est un chemin absolue commençant par /, utiliser directement
  if (assetPath.startsWith("/")) return assetPath;
  // Sinon préfixer avec /
  return `/${assetPath}`;
};