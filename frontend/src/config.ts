
export const API_BASE_URL = "/api";

// ✅ Fonction pour construire les URLs des assets statiques (uploads, images, etc.)
// Le backend sert les uploads à /uploads/** (pas /api/uploads/**)
export const getAssetUrl = (assetPath: string): string => {
  if (!assetPath) return "";
  // Si le chemin commence déjà par http ou https, retourner tel quel
  if (assetPath.startsWith("http")) return assetPath;
  // Si c'est un chemin absolue commençant par /, utiliser directement
  if (assetPath.startsWith("/")) return assetPath;
  // Sinon préfixer avec /
  return `/${assetPath}`;
};