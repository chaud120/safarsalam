import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from '@/contexts/AuthContext';
import { API_BASE_URL } from '@/config';

// Instance globale pour éviter plusieurs connexions
let globalSocket: Socket | null = null;

export const useSocket = () => {
  const socketRef = useRef<Socket | null>(null);
  const { token, isAuthenticated, isLoading } = useAuth();
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // ✅ Ne pas déconnecter pendant le chargement initial
    if (isLoading) {
      return;
    }

    // ✅ Si pas authentifié, déconnecter
    if (!isAuthenticated || !token) {
      if (globalSocket?.connected) {
        globalSocket.disconnect();
      }
      globalSocket = null;
      socketRef.current = null;
      setIsConnected(false);
      return;
    }

    // ✅ Si déjà connecté avec le même token, ne rien faire
    if (globalSocket?.connected && socketRef.current === globalSocket) {
      socketRef.current = globalSocket;
      return;
    }

    // ✅ Créer une nouvelle connexion avec le token mis à jour
    if (!globalSocket || !globalSocket.connected) {
      
      globalSocket = io(API_BASE_URL, {
        auth: {
          token: token, // 🔐 Passer le JWT pour l'authentification
        },
        reconnection: true,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        reconnectionAttempts: 5,
        // Important : Forcer la reconnexion si auth a changé
        forceNew: false,
      });

      // ✅ Événements de connexion
      globalSocket.on('connect', () => {
        setIsConnected(true);
      });

      globalSocket.on('disconnect', (reason) => {
        setIsConnected(false);
      });

      globalSocket.on('connect_error', (error) => {
        console.error('❌ Erreur connexion socket:', error);
      });

      globalSocket.on('auth_error', () => {
        console.error('❌ Erreur authentification socket - token invalide');
        // Le serveur a rejeté le token, déconnecter et nettoyer
        if (globalSocket?.connected) {
          globalSocket.disconnect();
        }
        globalSocket = null;
      });
    }

    socketRef.current = globalSocket;

    // ✅ Cleanup - ne pas déconnecter, juste nettoyer la ref
    return () => {
      // Garder globalSocket pour les autres composants
    };
  }, [isAuthenticated, token, isLoading]);

  // ✅ Reconnexion manuelle si nécessaire
  const reconnect = () => {
    if (globalSocket && !globalSocket.connected) {
      globalSocket.connect();
    }
  };

  return {
    socket: socketRef.current,
    isConnected,
    reconnect,
  };
};
