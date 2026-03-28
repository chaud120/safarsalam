import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getListeDiscussions } from "@/services/apiChat";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MessageSquare, Car, ChevronRight, ArrowLeft } from "lucide-react";

const MessagesList = () => {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const loadChats = async () => {
      try {
        const data = await getListeDiscussions();
        setConversations(data);
      } catch (err) {
        console.error("Erreur inbox:", err);
      } finally {
        setLoading(false);
      }
    };
    loadChats();
  }, []);

  if (loading) return <div className="p-10 text-center text-muted-foreground animate-pulse">Chargement de vos messages...</div>;

  return (
    <div className="max-w-2xl mx-auto min-h-screen bg-background border-x border-border">
      {/* Header avec Bouton Retour */}
      <div className="p-4 border-b bg-card sticky top-0 z-10 flex items-center gap-4">
        <button 
          onClick={() => navigate(-1)} 
          className="p-2 hover:bg-secondary rounded-full transition-colors"
          aria-label="Retour"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <h1 className="text-xl font-bold tracking-tight">Discussions</h1>
      </div>

      <div className="divide-y divide-border/50">
        {conversations.length > 0 ? (
          conversations.map((chat: any) => (
            <div
              key={`${chat.trajet_id}-${chat.interlocuteur_id}`}
              onClick={() => navigate(`/chat?trajet=${chat.trajet_id}&dest=${chat.interlocuteur_id}`)}
              className="flex items-center gap-4 p-4 hover:bg-secondary/40 cursor-pointer transition-colors group"
            >
              {/* Avatar style WhatsApp */}
              <div className="relative">
                <Avatar className="h-14 w-14 border-2 border-background shadow-sm group-hover:scale-105 transition-transform">
                  <AvatarImage src={chat.interlocuteur_avatar} alt={chat.interlocuteur_prenom} />
                  <AvatarFallback className="bg-primary text-primary-foreground font-bold">
                    {chat.interlocuteur_prenom ? chat.interlocuteur_prenom[0].toUpperCase() : "?"}
                  </AvatarFallback>
                </Avatar>
                
                {/* Badge de message non lu (point bleu) */}
                {chat.lu === 0 && (
                  <div className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 bg-blue-500 rounded-full border-2 border-background shadow-sm animate-pulse" />
                )}
              </div>

              {/* Contenu du message */}
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline mb-0.5">
                  <span className="font-bold text-foreground truncate text-sm sm:text-base">
                    {chat.interlocuteur_prenom} {chat.interlocuteur_nom}
                  </span>
                  <span className="text-[10px] text-muted-foreground whitespace-nowrap ml-2">
                    {new Date(chat.date_envoi).toLocaleDateString([], {hour: '2-digit', minute:'2-digit'})}
                  </span>
                </div>

                {/* Info trajet : Ville A ➔ Ville B */}
                <div className="flex items-center gap-1.5 text-[11px] text-primary font-semibold mb-1">
                  <Car className="w-3 h-3 shrink-0" />
                  <span className="truncate uppercase tracking-wider">
                    {chat.depart} <span className="text-muted-foreground/50 mx-0.5">➔</span> {chat.destination}
                  </span>
                </div>

                {/* Dernier message envoyé */}
                <p className={`text-sm truncate leading-snug ${chat.lu === 0 ? "text-foreground font-bold" : "text-muted-foreground"}`}>
                  {chat.dernier_message}
                </p>
              </div>

              <ChevronRight className="w-4 h-4 text-muted-foreground/30 group-hover:translate-x-1 transition-transform" />
            </div>
          ))
        ) : (
          <div className="flex flex-col items-center justify-center py-32 text-muted-foreground text-center px-6">
            <div className="bg-secondary/50 p-6 rounded-full mb-4">
              <MessageSquare className="w-12 h-12 opacity-20 text-foreground" />
            </div>
            <h3 className="text-lg font-medium text-foreground">Aucun message</h3>
            <p className="text-sm max-w-[200px] mt-1">
              Les discussions avec vos conducteurs ou passagers apparaîtront ici.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default MessagesList;