import { Search, User, Menu, X, Bell, ChevronDown, LogOut, Car, Settings, MessageSquare } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { fetchUserNotifications } from "@/services/apiNotification";
import { io } from "socket.io-client";
import { API_BASE_URL } from "@/config";
import { useAuth } from "@/contexts/AuthContext";

const Navbar = () => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0); 
  // --- AJOUT : État pour le badge de chat ---
  const [unreadMessages, setUnreadMessages] = useState(0); 

  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();

  useEffect(() => {
    if (user) {
      loadNotificationsCount(user.id);
      loadUnreadMessagesCount(user.id);

      // --- AJOUT : Configuration Socket sans casser le reste ---
      const socket = io(API_BASE_URL);
      socket.emit("join", user.id);

      socket.on("receive_message", (data) => {
        // Incrémente seulement si on n'est pas déjà sur la page du chat
        if (!location.pathname.includes("/chat")) {
          setUnreadMessages((prev) => prev + 1);
        }
      });

      return () => { socket.close(); };
    }
  }, [location.pathname, user]);

  useEffect(() => {
    // Gestion du clic extérieur (ton code d'origine)
    const handleClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const loadNotificationsCount = async (userId: string) => {
    try {
      const data = await fetchUserNotifications(userId);
      const count = data.filter((n: any) => n.lu === 0).length;
      setUnreadCount(count);
    } catch (error) {
      console.error("Erreur chargement badge:", error);
    }
  };

  const loadUnreadMessagesCount = async (userId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/messages/unread/${userId}`);
      if (response.ok) {
        const data = await response.json();
        setUnreadMessages(data.count || 0);
      }
    } catch (error) {
      console.error("Erreur chargement messages non-lus:", error);
    }
  };

  const handleLogout = () => {
    logout();
    setUnreadCount(0);
    setUnreadMessages(0);
    setUserMenuOpen(false);
    navigate("/login");
  };

  const handleClick = (location: string) => {
    navigate(location);
    if (location === "/mes-messages") {
      setUnreadMessages(0);
    }
  };

  return (
    <nav className="sticky top-0 z-50 bg-background border-b border-border">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          
          {/* Logo (Origine) */}
          <Link to="/" className="flex items-center gap-2">
            <span className="text-xl font-bold text-primary tracking-tight">SafarSalam</span>
          </Link>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-3">
            <Link to="/search" className="p-2 rounded-full hover:bg-secondary transition-colors">
              <Search className="w-5 h-5 text-foreground" />
            </Link>
            
            <Link to="/publish" className="px-4 py-2 rounded-full border-2 border-primary text-primary font-semibold text-sm hover:bg-primary hover:text-primary-foreground transition-colors">
              Proposer un trajet
            </Link>
            
            {user && (
              <>
                {/* AJOUT : Icône MessageSquare pour le Chat */}
                <button onClick={() => handleClick("/mes-messages")} className="p-2 rounded-full hover:bg-secondary transition-colors relative group">
                  <MessageSquare className="w-5 h-5 text-foreground group-hover:text-primary" />
                  {unreadMessages > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-destructive text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-bounce">
                      {unreadMessages > 9 ? "9+" : unreadMessages}
                    </span>
                  )}
                </button>

                {/* Badge Notifications (Origine) */}
                <Link to="/notifications" className="p-2 rounded-full hover:bg-secondary transition-colors relative group">
                  <Bell className="w-5 h-5 text-foreground group-hover:text-primary" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-destructive text-white text-[10px] font-bold rounded-full flex items-center justify-center animate-in zoom-in">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </Link>
              </>
            )}

            {/* Menu Utilisateur (Origine) */}
            <div className="relative" ref={menuRef}>
              <button 
                onClick={() => setUserMenuOpen(!userMenuOpen)} 
                className="p-1.5 rounded-full bg-primary text-primary-foreground flex items-center gap-2 pr-3"
              >
                <div className="bg-primary-foreground/20 p-1 rounded-full">
                  <User className="w-5 h-5" />
                </div>
                {user && <span className="text-xs font-bold hidden lg:block">{user.nom}</span>}
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-card rounded-xl border border-border shadow-lg py-2 z-50">
                  {user ? (
                    <>
                      <div className="px-4 py-2 border-b border-border mb-1">
                        <p className="text-[10px] text-muted-foreground uppercase font-bold">Compte</p>
                        <p className="text-sm font-medium truncate">{user.email}</p>
                      </div>
                      <Link to="/profile" className="flex items-center gap-3 px-4 py-3 hover:bg-secondary transition-colors" onClick={() => setUserMenuOpen(false)}>
                        <Settings className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm font-medium">Mon profil</span>
                      </Link>
                      <Link to="/my-trips" className="flex items-center gap-3 px-4 py-3 hover:bg-secondary transition-colors" onClick={() => setUserMenuOpen(false)}>
                        <Car className="w-4 h-4 text-muted-foreground" />
                        <span className="text-sm font-medium">Mes trajets</span>
                      </Link>
                      <div className="border-t border-border my-1" />
                      <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-destructive/10 text-destructive transition-colors text-left">
                        <LogOut className="w-4 h-4" />
                        <span className="text-sm font-bold">Déconnexion</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <Link to="/login" className="block px-4 py-2 text-sm font-semibold hover:bg-secondary">Connexion</Link>
                      <Link to="/register" className="block px-4 py-2 text-sm font-bold text-primary hover:bg-secondary">S'inscrire</Link>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Mobile toggle (Origine avec indicateur badge) */}
          <button className="md:hidden p-2" onClick={() => setMobileOpen(!mobileOpen)}>
            <div className="relative">
              {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              {!mobileOpen && (unreadCount > 0 || unreadMessages > 0) && (
                <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-destructive rounded-full border-2 border-background" />
              )}
            </div>
          </button>
        </div>

        {/* Mobile menu (Origine avec ajout Chat) */}
        {mobileOpen && (
          <div className="md:hidden pb-4 flex flex-col gap-2 animate-in slide-in-from-top-5">
            <Link to="/publish" className="py-2 font-medium border-b" onClick={() => setMobileOpen(false)}>Proposer un trajet</Link>
            
            {user ? (
              <>
                {/* AJOUT : Ligne Messages en mobile */}
                <Link to="/mes-messages" className="py-2 font-medium border-b flex justify-between" onClick={() => setMobileOpen(false)}>
                  Messages {unreadMessages > 0 && <span className="bg-blue-600 text-white px-2 rounded-full text-xs">{unreadMessages}</span>}
                </Link>
                <Link to="/notifications" className="py-2 font-medium border-b flex justify-between" onClick={() => setMobileOpen(false)}>
                  Notifications {unreadCount > 0 && <span className="bg-destructive text-white px-2 rounded-full text-xs">{unreadCount}</span>}
                </Link>
                <Link to="/my-trips" className="py-2 font-medium border-b" onClick={() => setMobileOpen(false)}>Mes trajets</Link>
                <Link to="/profile" className="py-2 font-medium border-b" onClick={() => setMobileOpen(false)}>Mon profil</Link>
                <button onClick={handleLogout} className="py-2 font-bold text-destructive text-left">Déconnexion</button>
              </>
            ) : (
              <div className="flex flex-col gap-2 pt-2">
                <Link to="/login" className="font-bold py-2" onClick={() => setMobileOpen(false)}>Connexion</Link>
                <Link to="/register" className="font-bold text-primary py-2" onClick={() => setMobileOpen(false)}>Inscription</Link>
              </div>
            )}
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;