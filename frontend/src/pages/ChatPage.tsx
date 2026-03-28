import { useState, useEffect, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Send, ChevronLeft, Loader2, Car, Image, Camera, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getConversation, envoyerMessage, uploadChatImage, MessageData } from "@/services/apiChat";
import { getTrajetById } from "@/services/apiTrajet";
import { getDriverProfile } from "@/services/apiUser";
import { useAuth } from "@/contexts/AuthContext";
import { uploadAvatar } from "@/services/apiUser";
import { getAssetUrl } from "@/config";
import { useToast } from "@/hooks/use-toast";
import { useSocket } from "@/hooks/useSocket"; // ✅ Nouveau hook

const ChatPage = () => {
  // ─── DÉTECTION MOBILE ────────────────────────────────────────────────────────
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
                   navigator.maxTouchPoints > 1;

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const { user } = useAuth();
  const { socket, isConnected } = useSocket(); // ✅ Utiliser le hook
  const { toast } = useToast();

  // Récupération des IDs depuis l'URL
  const trajetId = searchParams.get("trajet");
  const destinataireId = searchParams.get("dest");
  
  const [messages, setMessages] = useState<MessageData[]>([]);
  const [nouveauMessage, setNouveauMessage] = useState("");
  const [infosTrajet, setInfosTrajet] = useState<any>(null);
  const [infosInterlocuteur, setInfosInterlocuteur] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [showImageOptions, setShowImageOptions] = useState(false);

  // Récupération de l'utilisateur actuel
  const monId = user?.id;

  // 1. Charger les infos du trajet, de l'interlocuteur et l'historique
  useEffect(() => {
    const initChat = async () => {
      if (!trajetId || !destinataireId) return;

      try {
        setIsLoading(true);
        // Détails du trajet pour afficher le voyage
        const trajet = await getTrajetById(trajetId);
        setInfosTrajet(trajet);

        // ✅ CORRECTION: Charger les infos de l'interlocuteur (pas du conducteur du trajet)
        const interlocuteurData = await getDriverProfile(destinataireId);
        setInfosInterlocuteur(interlocuteurData?.user || null);

        // Historique des messages
        const historique = await getConversation(trajetId, destinataireId);
        setMessages(historique);

        // Rejoindre la "room" socket pour ce trajet (quand il est connecté)
        if (socket && isConnected) {
          socket.emit("join_chat", trajetId);
        }
      } catch (error) {
        console.error("Erreur initialisation chat:", error);
      } finally {
        setIsLoading(false);
      }
    };

    initChat();
  }, [trajetId, destinataireId, isConnected, socket]);

  // 2. Écouter les nouveaux messages en temps réel
  useEffect(() => {
    if (!socket) return; // Vérifier que socket existe

    socket.on("receive_message", (data: MessageData) => {
      // On n'ajoute le message que s'il concerne ce trajet
      if (data.trajet_id === trajetId) {
        setMessages((prev) => {
          // Éviter les doublons (si le message envoyé par nous revient via socket)
          const exists = prev.find((m) => m.id === data.id);
          if (exists) return prev;
          return [...prev, data];
        });
      }
    });

    return () => {
      if (socket) {
        socket.off("receive_message");
      }
    };
  }, [trajetId, socket]);

  // 3. Scroll automatique vers le bas
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Fonction pour uploader une image
  const handleImageUpload = async (file: File) => {
    if (!file || !trajetId || !destinataireId) {
      toast({
        title: "Erreur",
        description: "Paramètres manquants pour l'upload",
        variant: "destructive"
      });
      return;
    }

    setIsUploading(true);
    try {

      // Upload de l'image spécifiquement pour le chat
      const result = await uploadChatImage(file);

      if (result.success && result.imageUrl) {

        // Créer un message avec l'image
        const response = await envoyerMessage(trajetId, destinataireId, "", result.imageUrl);

        const msgSent = response.data;

        // Mise à jour de l'interface
        setMessages((prev) => [...prev, msgSent]);

        // Envoyer via Socket.io (seulement si connecté)
        if (socket && isConnected) {
          socket.emit("send_message", msgSent);
        }

        toast({
          title: "Image envoyée",
          description: "Votre image a été envoyée avec succès"
        });
      } else {
        throw new Error(result.error || "Erreur lors de l'upload");
      }
    } catch (error) {
      console.error("Erreur upload image:", error);
      toast({
        title: "Erreur d'envoi",
        description: `Impossible d'envoyer l'image: ${(error as Error).message}`,
        variant: "destructive"
      });
    } finally {
      setIsUploading(false);
      setShowImageOptions(false);
    }
  };

  // Gestionnaire de changement de fichier
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageUpload(file);
    }
    // Reset l'input
    e.target.value = '';
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nouveauMessage.trim() || !trajetId || !destinataireId) return;

    try {
      // 1. Envoyer à la base de données via l'API
      const response = await envoyerMessage(trajetId, destinataireId, nouveauMessage);
      
      // On récupère l'objet message créé (depuis la clé "data" renvoyée par ton backend)
      const msgSent = response.data; 

      // 2. Mise à jour immédiate de l'interface (Optimistic UI)
      setMessages((prev) => [...prev, msgSent]);
      
      // 3. Envoyer via Socket.io pour l'autre utilisateur (seulement si connecté)
      if (socket && isConnected) {
        socket.emit("send_message", msgSent);
      }
      
      setNouveauMessage("");
    } catch (error) {
      console.error("Erreur envoi:", error);
    }
  };

  if (isLoading) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-secondary/30">
      {/* HEADER */}
      <header className="p-4 bg-background border-b flex items-center gap-3 sticky top-0 z-10 shadow-sm">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ChevronLeft className="w-6 h-6" />
        </Button>
        
        <Avatar className="h-10 w-10 border">
          <AvatarImage src={infosInterlocuteur?.avatar} />
          <AvatarFallback className="bg-primary text-white">
            {infosInterlocuteur?.prenom?.[0] || "U"}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <h2 className="font-bold text-sm truncate">
            {infosInterlocuteur?.prenom} {infosInterlocuteur?.nom}
          </h2>
          <p className="text-[10px] text-muted-foreground flex items-center gap-1">
            <Car className="w-3 h-3" /> {infosTrajet?.depart} ➔ {infosTrajet?.destination}
          </p>
        </div>
      </header>

      {/* ZONE DES MESSAGES */}
      <main className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg, index) => {
          // Comparaison sécurisée des IDs
          const isMe = String(msg.expediteur_id) === String(monId);
          
          return (
            <div key={msg.id || index} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[75%] p-3 rounded-2xl text-sm shadow-sm ${
                isMe 
                ? "bg-primary text-primary-foreground rounded-tr-none" 
                : "bg-card text-foreground rounded-tl-none border border-border"
              }`}>
                {/* Vérifier si c'est une image */}
                {msg.image ? (
                  <div className="space-y-2">
                    <div className="relative max-w-xs">
                      <img
                        src={getAssetUrl(msg.image)}
                        alt="Image partagée"
                        className="w-full h-auto max-h-64 object-cover rounded-lg cursor-pointer border border-border shadow-sm"
                        onClick={() => window.open(getAssetUrl(msg.image), '_blank')}
                        style={{ maxWidth: '250px' }}
                      />
                      {/* Overlay discret pour indiquer que c'est cliquable */}
                      <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-10 transition-all duration-200 rounded-lg flex items-center justify-center">
                        <div className="opacity-0 hover:opacity-100 transition-opacity duration-200">
                          <svg className="w-8 h-8 text-white drop-shadow-lg" fill="currentColor" viewBox="0 0 20 20">
                            <path fillRule="evenodd" d="M4.083 9h1.946c.089-1.546.383-2.97.837-4.118A6.004 6.004 0 004.083 9zM10 2a8 8 0 100 16 8 8 0 000-16zm0 2c-.076 0-.232.032-.465.262-.238.234-.497.623-.737 1.182-.389.907-.673 2.142-.766 3.556h3.936c-.093-1.414-.377-2.649-.766-3.556-.24-.56-.5-.948-.737-1.182C10.232 4.032 10.076 4 10 4zm3.971 5c-.089-1.546-.383-2.97-.837-4.118A6.004 6.004 0 0115.917 9h-1.946zm-2.003 2H8.032c.093 1.414.377 2.649.766 3.556.24.56.5.948.737 1.182.233.23.389.262.465.262.076 0 .232-.032.465-.262.238-.234.498-.623.737-1.182.389-.907.673-2.142.766-3.556zm1.166 4.118c.454-1.147.748-2.572.837-4.118h1.946a6.004 6.004 0 01-2.783 4.118zm-6.268 0C6.412 13.97 6.118 12.546 6.03 11H4.083a6.004 6.004 0 002.783 4.118z" clipRule="evenodd" />
                          </svg>
                        </div>
                      </div>
                    </div>
                    <p className={`text-[9px] mt-1 opacity-70 ${isMe ? "text-right" : "text-left"}`}>
                      {msg.date_envoi ? new Date(msg.date_envoi).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ""}
                    </p>
                  </div>
                ) : (
                  <>
                    {msg.contenu}
                    <p className={`text-[9px] mt-1 opacity-70 ${isMe ? "text-right" : "text-left"}`}>
                       {msg.date_envoi ? new Date(msg.date_envoi).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : ""}
                    </p>
                  </>
                )}
              </div>
            </div>
          );
        })}
        <div ref={scrollRef} />
      </main>

      {/* INPUT : Barre d'envoi */}
      <footer className="p-4 bg-background border-t relative">
        {/* Options d'upload d'image */}
        {showImageOptions && (
          <div className="absolute bottom-16 left-4 right-4 bg-white border border-gray-200 rounded-lg shadow-lg p-4 z-20">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-medium text-gray-700">Ajouter une image</h3>
              <button
                onClick={() => setShowImageOptions(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-3">
              {/* Pour mobile: Caméra */}
              {isMobile && (
                <button
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={isUploading}
                  className="flex flex-col items-center gap-2 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  <Camera className="w-6 h-6 text-blue-500" />
                  <span className="text-xs text-gray-600">Caméra</span>
                </button>
              )}

              {/* Galerie/Explorateur de fichiers */}
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={isUploading}
                className="flex flex-col items-center gap-2 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              >
                <Image className="w-6 h-6 text-green-500" />
                <span className="text-xs text-gray-600">{isMobile ? "Galerie" : "Fichiers"}</span>
              </button>
            </div>

            {isUploading && (
              <div className="flex items-center gap-2 mt-3 text-sm text-gray-600">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Envoi en cours...</span>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSend} className="flex gap-2 max-w-4xl mx-auto">
          {/* Bouton pour ouvrir les options d'image */}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setShowImageOptions(!showImageOptions)}
            disabled={isUploading}
            className="shrink-0"
          >
            <Image className="w-4 h-4" />
          </Button>

          <Input
            placeholder="Écrivez votre message..."
            value={nouveauMessage}
            onChange={(e) => setNouveauMessage(e.target.value)}
            className="rounded-full bg-secondary/50 border-none focus-visible:ring-1"
          />
          <Button type="submit" size="icon" className="rounded-full shrink-0" disabled={isUploading}>
            <Send className="w-4 h-4" />
          </Button>
        </form>

        {/* Inputs cachés pour les fichiers */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        {isMobile && (
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileChange}
            className="hidden"
          />
        )}
      </footer>
    </div>
  );
};

export default ChatPage;