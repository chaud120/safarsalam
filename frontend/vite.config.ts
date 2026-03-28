import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { VitePWA } from "vite-plugin-pwa";

// ✅ Suppression de basicSsl pour éviter de forcer le HTTPS en développement
export default defineConfig(({ mode }) => ({
  server: {
    host: "localhost", // Utilisation de localhost au lieu de l'IP pour plus de fiabilité
    port: 8080,
    // On retire la configuration https pour rester en HTTP simple
    hmr: {
      overlay: false,
    },
    // ✅ Proxy — redirige les appels API vers le backend Node (Port 5000)
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
  plugins: [
    react(),
    // basicSsl() a été retiré ici également
    mode === "development" && componentTagger(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "robots.txt"],
      workbox: {
        navigateFallbackDenylist: [/^\/~oauth/],
        globPatterns: ["**/*.{js,css,html,ico,png,jpg,svg,woff,woff2}"],
      },
      manifest: {
        name: "SafarSalam - Covoiturage à Djibouti",
        short_name: "SafarSalam",
        description: "Plateforme de covoiturage et transport à Djibouti",
        theme_color: "#0052FF",
        background_color: "#ffffff",
        display: "browser",
        orientation: "portrait-primary",
        start_url: "/",
        scope: "/",
        icons: [
          { src: "/pwa-192x192.png", sizes: "192x192", type: "image/png" },
          { src: "/pwa-512x512.png", sizes: "512x512", type: "image/png" },
          { src: "/pwa-512x512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));