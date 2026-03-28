import { useState, useEffect } from "react";
import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Users, Car, Star, AlertTriangle, TrendingUp,
  ShieldAlert, ArrowUpRight, Activity, Clock, Loader2,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";

// ─── Types (Revenus retirés) ──────────────────────────────────────────────────

interface DashboardData {
  global: {
    users: number;
    trips: number;
    reservations: number;
    reviews: number;
    reports: number;
  };
  tripStatus:     { name: string; value: number; color: string }[];
  popularRoutes:  { route: string; count: number }[];
  alerts:         { name: string; count: number }[];
  tripsPerMonth:  { month: string; trajets: number; reservations: number }[];
  usersPerMonth:  { month: string; inscrits: number; actifs?: number }[];
  recentActivity: {
    reports: { id: string; reason: string; status: string; createdAt: string; fromUser: { name: string } }[];
    trips:   { id: string; departure: string; destination: string; status: string; date: string; driver: { name: string } }[];
  };
}

const API_BASE = import.meta.env.VITE_API_URL ?? "/api";

const getToken = () =>
  localStorage.getItem("token") ??
  localStorage.getItem("authToken") ??
  localStorage.getItem("jwt") ??
  "";

const statusTripBadge = (status: string) => {
  const map: Record<string, string> = {
    active:  "bg-green-100 text-green-800",
    complet: "bg-blue-100 text-blue-800",
    annule:  "bg-red-100 text-red-800",
    termine: "bg-gray-100 text-gray-700",
  };
  const labelMap: Record<string, string> = {
    active: "Actif", complet: "Complet", annule: "Annulé", termine: "Terminé",
  };
  return { cls: map[status] ?? "bg-gray-100 text-gray-700", label: labelMap[status] ?? status };
};

const statusReportBadge = (status: string) => {
  const map: Record<string, { cls: string; label: string }> = {
    pending:  { cls: "bg-yellow-100 text-yellow-800", label: "En attente" },
    reviewed: { cls: "bg-blue-100 text-blue-800",    label: "Examiné"   },
    resolved: { cls: "bg-green-100 text-green-800",  label: "Résolu"    },
  };
  return map[status] ?? { cls: "bg-gray-100 text-gray-700", label: status };
};

const AdminDashboard = () => {
  const [data, setData]       = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState<string | null>(null);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [showAllActivity, setShowAllActivity] = useState(false);

  const fetchStats = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`${API_BASE}/admin/dashboard-stats`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) throw new Error(`Erreur serveur : ${res.status}`);
      const json = await res.json();
      if (!json.success) throw new Error(json.message ?? "Erreur inconnue");
      setData(json.data);
      setLastUpdate(new Date());
    } catch (err: any) {
      setError(err.message ?? "Impossible de charger le tableau de bord");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStats(); }, []);

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex flex-col items-center justify-center h-96 gap-4 text-muted-foreground">
          <Loader2 className="w-10 h-10 animate-spin text-primary" />
          <p className="text-sm">Chargement du tableau de bord…</p>
        </div>
      </AdminLayout>
    );
  }

  if (error || !data) {
    return (
      <AdminLayout>
        <div className="flex flex-col items-center justify-center h-96 gap-4">
          <AlertTriangle className="w-10 h-10 text-destructive" />
          <p className="text-sm text-destructive">{error ?? "Données indisponibles"}</p>
          <Button onClick={fetchStats} variant="outline" size="sm">Réessayer</Button>
        </div>
      </AdminLayout>
    );
  }

  // Cartes statistiques sans Revenus
  const statCards = [
    { label: "Utilisateurs",     value: data.global.users,        icon: Users,       bg: "bg-primary/10",      color: "text-primary",        link: "/admin/users"       },
    { label: "Trajets publiés",  value: data.global.trips,        icon: Car,         bg: "bg-green-50",        color: "text-green-600",      link: "/admin/trips"       },
    { label: "Réservations",     value: data.global.reservations, icon: TrendingUp,  bg: "bg-blue-50",         color: "text-blue-600",       link: "/admin/trips"       },
    { label: "Avis",             value: data.global.reviews,      icon: Star,        bg: "bg-yellow-50",       color: "text-yellow-600",     link: "/admin/reviews"     },
    { label: "Signalements",     value: data.global.reports,      icon: AlertTriangle,bg: "bg-destructive/10", color: "text-destructive",    link: "/admin/reports"     },
  ];

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-8">

        {/* En-tête */}
        <div className="flex items-center justify-between gap-6">
          <div>
            <h1 className="text-4xl font-black text-foreground">Tableau de bord</h1>
            <p className="text-muted-foreground mt-2">Vue d'ensemble complète de la plateforme SafarSalam</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="text-right">
              <Badge variant="outline" className="gap-1.5 text-xs px-3 py-1.5 border-green-200 bg-green-50 text-green-700">
                <Activity className="w-3 h-3 animate-pulse" /> Temps réel
              </Badge>
              <p className="text-xs text-muted-foreground mt-2">
                MAJ : {lastUpdate.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
              </p>
            </div>
            <Button 
              onClick={fetchStats} 
              variant="default" 
              size="sm" 
              className="gap-2 rounded-lg"
            >
              <Activity className="w-4 h-4" />
              Actualiser
            </Button>
          </div>
        </div>

        {/* Cartes statistiques */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {statCards.map((s) => (
            <Link key={s.label} to={s.link} className="group">
              <Card className="hover:shadow-lg hover:border-primary/50 transition-all duration-300 cursor-pointer transform hover:-translate-y-1">
                <CardContent className="flex items-center gap-4 p-5">
                  <div className={`p-3 rounded-xl ${s.bg} group-hover:scale-110 transition-transform duration-300`}>
                    <s.icon className={`w-6 h-6 ${s.color}`} />
                  </div>
                  <div className="flex-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">{s.label}</p>
                    <p className="text-2xl font-bold text-foreground">{s.value}</p>
                  </div>
                  {s.label !== "Signalements" && (
                    <ArrowUpRight className="w-4 h-4 text-green-600 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform duration-300" />
                  )}
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>

        {/* Graphe unique ligne 1 : Trajets & Réservations */}
        <div className="grid grid-cols-1 gap-6">
          <Card>
            <CardHeader><CardTitle className="text-lg">Trajets &amp; Réservations / mois</CardTitle></CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={data.tripsPerMonth}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                  <YAxis allowDecimals={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                  <Bar dataKey="trajets"      fill="hsl(220, 100%, 50%)" radius={[6,6,0,0]} name="Trajets"       />
                  <Bar dataKey="reservations" fill="hsl(220, 100%, 75%)" radius={[6,6,0,0]} name="Réservations"  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Graphes ligne 2 : Pie + Routes + Alertes */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Répartition des trajets */}
          <Card>
            <CardHeader><CardTitle className="text-lg">Répartition des trajets</CardTitle></CardHeader>
            <CardContent className="flex items-center justify-center gap-6">
              <ResponsiveContainer width={180} height={180}>
                <PieChart>
                  <Pie data={data.tripStatus} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="value" paddingAngle={4}>
                    {data.tripStatus.map((entry, i) => <Cell key={i} fill={entry.color} />)}
                  </Pie>
                  <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-col gap-2">
                {data.tripStatus.map((d) => (
                  <div key={d.name} className="flex items-center gap-2 text-sm">
                    <div className="w-3 h-3 rounded-full" style={{ background: d.color }} />
                    <span className="text-muted-foreground">{d.name}</span>
                    <span className="font-bold text-foreground">{d.value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Routes populaires */}
          <Card>
            <CardHeader><CardTitle className="text-lg">Routes populaires</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              {data.popularRoutes.length === 0
                ? <p className="text-sm text-muted-foreground">Aucune donnée</p>
                : data.popularRoutes.map((r, i) => {
                    const max = data.popularRoutes[0]?.count ?? 1;
                    return (
                      <div key={r.route} className="flex items-center gap-3">
                        <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                          i === 0 ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"
                        }`}>{i + 1}</span>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-foreground">{r.route}</p>
                          <div className="w-full bg-secondary rounded-full h-1.5 mt-1">
                            <div className="bg-primary h-1.5 rounded-full" style={{ width: `${(r.count / max) * 100}%` }} />
                          </div>
                        </div>
                        <span className="text-sm font-bold text-foreground">{r.count}</span>
                      </div>
                    );
                  })
              }
            </CardContent>
          </Card>

          {/* Alertes */}
          <Card className="border-destructive/20 bg-destructive/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-destructive animate-pulse" /> Alertes critiques
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {data.alerts.length === 0 ? (
                <div className="text-center py-4">
                  <p className="text-sm text-muted-foreground">✅ Aucune alerte actuellement</p>
                </div>
              ) : (
                <>
                  {data.alerts.slice(0, 3).map(({ name, count }) => (
                    <div key={name} className="flex items-center justify-between p-3 rounded-lg bg-white border border-destructive/10 hover:border-destructive/30 transition-colors">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{name}</p>
                        <p className="text-xs text-muted-foreground">{count} cas détecté(s)</p>
                      </div>
                      <Badge variant="destructive" className="text-xs">Critique</Badge>
                    </div>
                  ))}
                  {data.alerts.length > 3 && (
                    <p className="text-xs text-muted-foreground text-center pt-2">
                      +{data.alerts.length - 3} alertes supplémentaires
                    </p>
                  )}
                </>
              )}
              <Link to="/admin/reports" className="block pt-1">
                <Button variant="outline" size="sm" className="rounded-lg w-full text-xs border-destructive/30 hover:border-destructive">
                  Voir tous les signalements →
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>

        {/* Inscriptions & Activité */}
        {/* Inscriptions & Activité */}
<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
  <Card>
    <CardHeader><CardTitle className="text-lg">Croissance utilisateurs</CardTitle></CardHeader>
    <CardContent>
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={data.usersPerMonth}>
          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
          <XAxis dataKey="month" tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
          <YAxis allowDecimals={false} tick={{ fill: "hsl(var(--muted-foreground))", fontSize: 12 }} />
          <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
          <Line type="monotone" dataKey="inscrits" stroke="hsl(220, 100%, 50%)" strokeWidth={2.5} dot={{ fill: "hsl(220, 100%, 50%)", r: 4 }} name="Inscrits" />
          <Line type="monotone" dataKey="actifs" stroke="hsl(142, 76%, 36%)" strokeWidth={2.5} dot={{ fill: "hsl(142, 76%, 36%)", r: 4 }} name="Actifs" />
        </LineChart>
      </ResponsiveContainer>
    </CardContent>
  </Card>

  <Card className="flex flex-col">
    <CardHeader><CardTitle className="text-lg">Activité récente</CardTitle></CardHeader>
    <CardContent className="flex flex-col flex-1 min-h-[250px]">
      {(() => {
        const reports = (data.recentActivity?.reports ?? []).map((r) => ({
          key: `report-${r.id}`,
          date: new Date(r.createdAt),
          node: (() => {
            const badge = statusReportBadge(r.status);
            const bgColor = r.status === "pending"
              ? "bg-yellow-50 border border-yellow-200"
              : r.status === "reviewed"
              ? "bg-blue-50 border border-blue-200"
              : "bg-green-50 border border-green-200";
            return (
              <div key={`report-${r.id}`} className={`flex items-center gap-3 p-3 rounded-xl ${bgColor}`}>
                <AlertTriangle className={`w-4 h-4 shrink-0 ${
                  r.status === "pending" ? "text-yellow-500" :
                  r.status === "reviewed" ? "text-blue-500" : "text-green-500"
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{r.reason}</p>
                  <p className="text-xs text-muted-foreground">Par {r.fromUser.name} · {new Date(r.createdAt).toLocaleDateString("fr-FR")}</p>
                </div>
                <Badge className={`text-xs border-0 shrink-0 ${badge.cls}`}>{badge.label}</Badge>
              </div>
            );
          })(),
        }));

        const trips = (data.recentActivity?.trips ?? []).map((t) => ({
          key: `trip-${t.id}`,
          date: new Date(t.date),
          node: (() => {
            const badge = statusTripBadge(t.status);
            const bgColor = t.status === "active"
              ? "bg-green-50 border border-green-200"
              : t.status === "complet"
              ? "bg-blue-50 border border-blue-200"
              : t.status === "annule"
              ? "bg-red-50 border border-red-200"
              : "bg-secondary";
            return (
              <div key={`trip-${t.id}`} className={`flex items-center gap-3 p-3 rounded-xl ${bgColor}`}>
                <Car className={`w-4 h-4 shrink-0 ${
                  t.status === "active" ? "text-green-600" :
                  t.status === "complet" ? "text-blue-600" :
                  t.status === "annule" ? "text-red-500" : "text-primary"
                }`} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">{t.departure} → {t.destination}</p>
                  <p className="text-xs text-muted-foreground">{t.driver.name} · {new Date(t.date).toLocaleDateString("fr-FR")}</p>
                </div>
                <Badge className={`text-xs border-0 shrink-0 ${badge.cls}`}>{badge.label}</Badge>
              </div>
            );
          })(),
        }));

        const allItems = [...reports, ...trips].sort((a, b) => b.date.getTime() - a.date.getTime());
        const LIMIT = 5;
        const visibleItems = showAllActivity ? allItems : allItems.slice(0, LIMIT);

        if (allItems.length === 0) {
          return <p className="text-sm text-muted-foreground text-center py-6">Aucune activité récente</p>;
        }

        return (
          <>
            <div className="space-y-3 flex-1">
              {visibleItems.map((item) => item.node)}
            </div>
            {allItems.length > LIMIT && (
              <div className="pt-3 border-t border-border mt-3">
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full w-full text-xs"
                  onClick={() => setShowAllActivity((prev) => !prev)}
                >
                  {showAllActivity ? "Voir moins ↑" : `Voir plus (${allItems.length - LIMIT} de plus) →`}
                </Button>
              </div>
            )}
          </>
        );
      })()}
    </CardContent>
  </Card>
</div>  </div>
    </AdminLayout>
  );
};

export default AdminDashboard;