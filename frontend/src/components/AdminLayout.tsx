import { ReactNode, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { 
  LayoutDashboard, Users, Car, Flag, Star, Settings, 
  LogOut, Menu, X, ChevronRight 
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "./ui/button";

interface AdminLayoutProps {
  children: ReactNode;
}

const AdminLayout = ({ children }: AdminLayoutProps) => {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const navItems = [
    { label: "Tableau de bord", path: "/admin/dashboard", icon: LayoutDashboard },
    { label: "Utilisateurs", path: "/admin/users", icon: Users },
    { label: "Trajets", path: "/admin/trips", icon: Car },
    { label: "Avis", path: "/admin/reviews", icon: Star },
    { label: "Signalements", path: "/admin/reports", icon: Flag },
    { label: "Paramètres", path: "/admin/settings", icon: Settings },
  ];

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  return (
    <div className="flex h-screen bg-background">
      {/* Sidebar */}
      <div
        className={`${
          sidebarOpen ? "w-64" : "w-20"
        } bg-gradient-to-b from-slate-800 to-slate-900 text-white transition-all duration-300 flex flex-col shadow-xl border-r border-slate-700`}
      >
        {/* Logo / Brand */}
        <div className="p-4 flex items-center justify-between border-b border-slate-700/50">
          {sidebarOpen && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center font-bold text-white">
                SS
              </div>
              <div className="font-bold text-sm">Admin</div>
            </div>
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 hover:bg-slate-700 rounded-lg transition-colors ml-auto"
            title={sidebarOpen ? "Replier" : "Déplier"}
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto py-6 px-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg transition-all duration-200 group ${
                  active
                    ? "bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-lg shadow-blue-600/20"
                    : "text-slate-300 hover:bg-slate-700/50 hover:text-white"
                }`}
                title={!sidebarOpen ? item.label : ""}
              >
                <Icon size={20} className={`shrink-0 ${active ? "" : "group-hover:scale-110"} transition-transform`} />
                {sidebarOpen ? (
                  <>
                    <span className="text-sm font-medium flex-1">{item.label}</span>
                    {active && <ChevronRight size={16} />}
                  </>
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* User Section */}
        <div className="border-t border-slate-700/50 p-3 space-y-2">
          {sidebarOpen ? (
            <>
              <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
                Connecté
              </div>
              <div className="px-3 py-2 rounded-lg bg-slate-700/30 border border-slate-600/50 text-xs text-slate-200 truncate">
                {user ? `${user.prenom} ${user.nom}` : "Administrateur"}
              </div>
            </>
          ) : null}
          <button
            onClick={handleLogout}
            className={`w-full flex items-center gap-2 px-3 py-2.5 text-slate-300 hover:bg-slate-700/50 hover:text-red-400 rounded-lg transition-all duration-200 text-sm font-medium ${
              !sidebarOpen ? "justify-center" : ""
            }`}
            title={!sidebarOpen ? "Déconnexion" : ""}
          >
            <LogOut size={18} />
            {sidebarOpen && <span>Déconnexion</span>}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header with Breadcrumb */}
        <div className="bg-white border-b border-slate-200 shadow-sm">
          <div className="px-6 py-4 flex items-center justify-between min-h-16">
            <div>
              <h1 className="text-2xl font-bold text-foreground">
                {navItems.find((item) => isActive(item.path))?.label || "Tableau de bord"}
              </h1>
              <p className="text-xs text-muted-foreground mt-1">SafarSalam Platform</p>
            </div>
            <div className="flex items-center gap-4">
              <span className="text-sm text-muted-foreground">
                {user?.email || "Administrateur"}
              </span>
            </div>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-auto bg-gradient-to-br from-slate-50 to-slate-100">
          <div className="p-8 max-w-full">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminLayout;
