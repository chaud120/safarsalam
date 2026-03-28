import { useState, useEffect } from "react";
import { Bell, CheckCheck, Bookmark, MessageCircle, AlertCircle, Loader2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import { Link } from "react-router-dom";
// On utilise tes noms de fonctions exacts ici
import { 
  fetchUserNotifications, 
  markNotificationAsRead, 
  markAllNotificationsAsRead 
} from "@/services/apiNotification";
import { useAuth } from "@/contexts/AuthContext";

const iconMap: Record<string, React.ElementType> = {
  reservation: Bookmark,
  trajet: AlertCircle,
  systeme: Bell,
  message: MessageCircle,
};

const Notifications = () => {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { user } = useAuth();

  const userId = user?.id;

  useEffect(() => {
    if (userId) {
      loadData();
    }
  }, [userId]);

  const loadData = async () => {
    try {
      const data = await fetchUserNotifications(userId);
      setNotifications(data);
    } catch (error) {
      console.error("Erreur:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMarkAllRead = async () => {
    if (!userId) return;
    try {
      await markAllNotificationsAsRead(userId);
      setNotifications(prev => prev.map(n => ({ ...n, lu: 1 })));
    } catch (error) {
      console.error(error);
    }
  };

  const handleRead = async (id: string) => {
    try {
      await markNotificationAsRead(id);
      setNotifications(prev => 
        prev.map(n => n.id === id ? { ...n, lu: 1 } : n)
      );
    } catch (error) {
      console.error(error);
    }
  };

  const unreadCount = notifications.filter(n => n.lu === 0).length;

  return (
    <div className="min-h-screen flex flex-col bg-secondary">
      <Navbar />
      <div className="flex-1 max-w-2xl mx-auto w-full px-4 py-6">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-2xl font-bold text-foreground">
            Notifications
            {unreadCount > 0 && (
              <span className="ml-2 text-sm bg-primary text-primary-foreground px-2 py-0.5 rounded-full">
                {unreadCount}
              </span>
            )}
          </h1>
          {unreadCount > 0 && (
            <button onClick={handleMarkAllRead} className="text-sm text-primary hover:underline flex items-center gap-1">
              <CheckCheck className="w-4 h-4" /> Tout marquer lu
            </button>
          )}
        </div>

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : notifications.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground bg-card rounded-xl border border-dashed">
            <Bell className="w-12 h-12 mx-auto mb-4 opacity-20" />
            <p>Aucune notification pour le moment</p>
          </div>
        ) : (
          <div className="space-y-2">
            {notifications.map(n => {
              const Icon = iconMap[n.type] || Bell;
              const isUnread = n.lu === 0;

              return (
                <Link
                  key={n.id}
                  to={n.lien || "#"}
                  className={`block bg-card rounded-xl border p-4 transition-all hover:shadow-md ${
                    isUnread ? "border-primary/30 bg-primary/5 shadow-sm" : "border-border opacity-80"
                  }`}
                  onClick={() => isUnread && handleRead(n.id)}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                      isUnread ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    }`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start">
                        <p className={`text-sm font-bold ${isUnread ? "text-foreground" : "text-muted-foreground"}`}>
                          {n.titre}
                        </p>
                        <span className="text-[10px] text-muted-foreground uppercase font-medium">
                          {n.type}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground mt-0.5 leading-relaxed">{n.message}</p>
                      <p className="text-xs text-muted-foreground mt-2 font-medium">
                        {getTimeAgo(n.date_creation)}
                      </p>
                    </div>
                    {isUnread && <div className="w-2.5 h-2.5 rounded-full bg-primary shrink-0 mt-2 animate-pulse" />}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

function getTimeAgo(dateStr: string): string {
  if (!dateStr) return "À l'instant";
  const date = new Date(dateStr);
  const diff = Date.now() - date.getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "À l'instant";
  if (mins < 60) return `Il y a ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `Il y a ${hours}h`;
  const days = Math.floor(hours / 24);
  return `Il y a ${days}j`;
}

export default Notifications;