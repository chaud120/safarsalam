import { useState, useEffect } from "react";
import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Search, CheckCircle, Eye, XCircle, Ban,
  ShieldAlert, Clock, Loader2, AlertCircle,
  ChevronDown, ChevronUp,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

// ─── Types ────────────────────────────────────────────────────────────────────

type ReportStatus = "pending" | "reviewed" | "resolved";
type ReportType   = "trip" | "driver" | "passenger";
type ReportFilter = "all" | "pending" | "reviewed" | "resolved" | "ignored";

interface Report {
  id: string;
  reason: string;
  description: string;
  type: ReportType;
  status: ReportStatus;
  createdAt: string;
  fromUser: { id: string; name: string };
  toUser:   { id: string; name: string } | null;
  trajet:   { id: string; depart: string; destination: string } | null;
  ignored?: boolean;
}

// ─── Config UI ────────────────────────────────────────────────────────────────

const statusConfig: Record<string, { label: string; color: string; icon: typeof Clock }> = {
  pending:  { label: "En attente", color: "bg-yellow-100 text-yellow-800",   icon: Clock       },
  reviewed: { label: "Examiné",    color: "bg-blue-100 text-blue-800",       icon: Eye         },
  resolved: { label: "Résolu",     color: "bg-green-100 text-green-800",     icon: CheckCircle },
  ignored:  { label: "Ignoré",     color: "bg-muted text-muted-foreground",  icon: XCircle     },
};

const typeLabels: Record<ReportType, { label: string; color: string }> = {
  trip:      { label: "Trajet",     color: "bg-blue-100 text-blue-800"    },
  driver:    { label: "Conducteur", color: "bg-orange-100 text-orange-800" },
  passenger: { label: "Passager",   color: "bg-purple-100 text-purple-800" },
};

const API       = import.meta.env.VITE_API_URL ?? "/api";
const PAGE_SIZE = 10;

const getToken = () =>
  localStorage.getItem("token") ??
  localStorage.getItem("authToken") ??
  localStorage.getItem("jwt") ??
  "";

// ─── Composant ────────────────────────────────────────────────────────────────

const AdminReports = () => {
  const { toast } = useToast();

  const [reports,      setReports]      = useState<Report[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState<string | null>(null);
  const [search,       setSearch]       = useState("");
  const [filter,       setFilter]       = useState<ReportFilter>("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [pending,      setPending]      = useState<Set<string>>(new Set());
  const [actionDialog, setActionDialog] = useState<{
    id: string; action: "suspend" | "resolve"; userId?: string;
  } | null>(null);

  // ── Chargement ──────────────────────────────────────────────────────────────
  useEffect(() => { fetchReports(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Réinitialise la pagination quand filtre ou recherche change
  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [filter, search]);

  const fetchReports = async () => {
    setLoading(true); setError(null);
    try {
      const res  = await fetch(`${API}/admin/reports`, { headers: { Authorization: `Bearer ${getToken()}` } });
      const json = await res.json();
      if (!json.success) throw new Error(json.message ?? "Erreur serveur");
      setReports(json.data.map((r: Report) => ({ ...r, ignored: false })));
    } catch (err: any) {
      setError(err.message ?? "Impossible de charger les signalements");
    } finally {
      setLoading(false);
    }
  };

  const markPending   = (id: string) => setPending(p => new Set(p).add(id));
  const unmarkPending = (id: string) => setPending(p => { const s = new Set(p); s.delete(id); return s; });

  // ── Actions ─────────────────────────────────────────────────────────────────
  const updateStatus = async (id: string, newStatus: ReportStatus) => {
    markPending(id);
    try {
      const res  = await fetch(`${API}/admin/reports/${id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
        body: JSON.stringify({ status: newStatus }),
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setReports(prev => prev.map(r => r.id === id ? { ...r, status: newStatus } : r));
      toast({ title: "Statut mis à jour" });
    } catch (err: any) {
      toast({ title: "Erreur", description: err.message, variant: "destructive" });
    } finally { unmarkPending(id); }
  };

  const ignoreReport = (id: string) => {
    setReports(prev => prev.map(r => r.id === id ? { ...r, ignored: true } : r));
    toast({ title: "Signalement ignoré" });
  };

  const confirmAction = async () => {
    if (!actionDialog) return;
    markPending(actionDialog.id);
    try {
      if (actionDialog.action === "suspend" && actionDialog.userId) {
        const res  = await fetch(`${API}/admin/users/${actionDialog.userId}/suspend`, {
          method: "PUT", headers: { Authorization: `Bearer ${getToken()}` },
        });
        const json = await res.json();
        if (!json.success) throw new Error(json.message);
        toast({ title: "Utilisateur suspendu", variant: "destructive" });
      }
      await updateStatus(actionDialog.id, "resolved");
    } catch (err: any) {
      toast({ title: "Erreur", description: err.message, variant: "destructive" });
    } finally {
      unmarkPending(actionDialog.id);
      setActionDialog(null);
    }
  };

  // ── Filtrage ─────────────────────────────────────────────────────────────────
  const filtered = reports
    .filter(r => {
      if (filter === "pending")  return r.status === "pending"  && !r.ignored;
      if (filter === "reviewed") return r.status === "reviewed" && !r.ignored;
      if (filter === "resolved") return r.status === "resolved" && !r.ignored;
      if (filter === "ignored")  return r.ignored;
      return true;
    })
    .filter(r => {
      const q = search.toLowerCase();
      return (
        r.reason.toLowerCase().includes(q) ||
        r.description.toLowerCase().includes(q) ||
        r.fromUser.name.toLowerCase().includes(q) ||
        (r.toUser?.name ?? "").toLowerCase().includes(q)
      );
    });

  const visible      = filtered.slice(0, visibleCount);
  const hasMore      = visibleCount < filtered.length;
  const remaining    = filtered.length - visibleCount;
  const pendingCount = reports.filter(r => r.status === "pending" && !r.ignored).length;

  const filtersDef: { key: ReportFilter; label: string; count?: number }[] = [
    { key: "all",      label: "Tous"                          },
    { key: "pending",  label: "En attente", count: pendingCount },
    { key: "reviewed", label: "Examinés"                      },
    { key: "resolved", label: "Résolus"                       },
    { key: "ignored",  label: "Ignorés"                       },
  ];

  // ── Rendu ────────────────────────────────────────────────────────────────────
  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">

        {/* En-tête */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-foreground">Signalements</h1>
            <p className="text-muted-foreground mt-1">
              {reports.length} total · {pendingCount} en attente
            </p>
          </div>
          {pendingCount > 0 && (
            <div className="flex items-center gap-2 bg-destructive/10 text-destructive px-4 py-2 rounded-xl">
              <ShieldAlert className="w-5 h-5" />
              <span className="text-sm font-semibold">{pendingCount} à traiter</span>
            </div>
          )}
        </div>

        {/* Filtres */}
        <div className="flex gap-1 flex-wrap">
          {filtersDef.map(f => (
            <Button key={f.key} size="sm"
              variant={filter === f.key ? "default" : "outline"}
              className="rounded-full text-xs gap-1"
              onClick={() => setFilter(f.key)}>
              {f.label}
              {f.count !== undefined && <span className="opacity-70">({f.count})</span>}
            </Button>
          ))}
        </div>

        <Card>
          <CardHeader>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher..."
                className="pl-10"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </CardHeader>

          <CardContent className="space-y-3">
            {loading && (
              <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
                <Loader2 className="w-5 h-5 animate-spin" /><span>Chargement des signalements…</span>
              </div>
            )}
            {!loading && error && (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-destructive">
                <AlertCircle className="w-8 h-8" />
                <p className="text-sm">{error}</p>
                <Button size="sm" variant="outline" onClick={fetchReports}>Réessayer</Button>
              </div>
            )}
            {!loading && !error && filtered.length === 0 && (
              <p className="text-center py-16 text-muted-foreground text-sm">Aucun signalement trouvé.</p>
            )}

            {!loading && !error && visible.map(r => {
              const cfg     = r.ignored ? statusConfig.ignored : statusConfig[r.status];
              const typeCfg = typeLabels[r.type];
              const fromIni = r.fromUser.name.split(" ").map(n => n[0]).join("");
              const busy    = pending.has(r.id);
              return (
                <div key={r.id}
                  className={`p-4 rounded-xl border transition-opacity ${
                    r.status === "pending" && !r.ignored
                      ? "border-yellow-300 bg-yellow-50/30"
                      : "border-border"
                  } ${r.ignored ? "opacity-40" : ""}`}>
                  <div className="flex items-start gap-4">
                    <Avatar className="w-10 h-10 shrink-0">
                      <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">{fromIni}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="font-semibold text-sm text-foreground">{r.reason}</span>
                        <Badge className={`text-[10px] border-0 ${typeCfg.color}`}>{typeCfg.label}</Badge>
                        <Badge className={`text-[10px] border-0 ${cfg.color}`}>{cfg.label}</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-1">{r.description}</p>
                      <p className="text-xs text-muted-foreground">
                        Par <span className="font-medium">{r.fromUser.name}</span>
                        {r.toUser  && <> · Contre <span className="font-medium">{r.toUser.name}</span></>}
                        {r.trajet  && <> · {r.trajet.depart} → {r.trajet.destination}</>}
                        {" · "}{new Date(r.createdAt).toLocaleDateString("fr-FR")}
                      </p>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-1 shrink-0 flex-wrap justify-end">
                      {!r.ignored && r.status === "pending" && (
                        <>
                          <Button size="sm" variant="outline" className="rounded-full text-xs gap-1 h-8"
                            disabled={busy} onClick={() => updateStatus(r.id, "reviewed")}>
                            {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Eye className="w-3 h-3" />}
                            Examiner
                          </Button>
                          <Button size="sm" variant="outline" className="rounded-full text-xs gap-1 h-8"
                            disabled={busy} onClick={() => ignoreReport(r.id)}>
                            <XCircle className="w-3 h-3" /> Ignorer
                          </Button>
                        </>
                      )}
                      {!r.ignored && r.status !== "resolved" && (
                        <Button size="sm" className="rounded-full text-xs gap-1 h-8"
                          disabled={busy} onClick={() => setActionDialog({ id: r.id, action: "resolve" })}>
                          <CheckCircle className="w-3 h-3" /> Résoudre
                        </Button>
                      )}
                      {!r.ignored && r.status !== "resolved" && r.toUser && (
                        <Button size="sm" variant="destructive" className="rounded-full text-xs gap-1 h-8"
                          disabled={busy}
                          onClick={() => setActionDialog({ id: r.id, action: "suspend", userId: r.toUser!.id })}>
                          <Ban className="w-3 h-3" /> Suspendre
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </CardContent>

          {/* Afficher plus / moins */}
          {!loading && !error && filtered.length > PAGE_SIZE && (
            <CardFooter className="justify-center gap-3 pt-0 pb-4">
              {hasMore && (
                <Button variant="outline" className="rounded-full gap-2 text-sm"
                  onClick={() => setVisibleCount(prev => prev + PAGE_SIZE)}>
                  <ChevronDown className="w-4 h-4" />
                  Afficher plus
                  <span className="text-muted-foreground text-xs">({remaining} restant{remaining > 1 ? "s" : ""})</span>
                </Button>
              )}
              {visibleCount > PAGE_SIZE && (
                <Button variant="ghost" className="rounded-full gap-2 text-sm text-muted-foreground"
                  onClick={() => setVisibleCount(PAGE_SIZE)}>
                  <ChevronUp className="w-4 h-4" /> Afficher moins
                </Button>
              )}
              {!hasMore && (
                <p className="text-xs text-muted-foreground">Tous les signalements sont affichés</p>
              )}
            </CardFooter>
          )}
        </Card>
      </div>

      {/* Dialog confirmation */}
      <Dialog open={!!actionDialog} onOpenChange={() => setActionDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {actionDialog?.action === "suspend" ? "Suspendre l'utilisateur ?" : "Marquer comme résolu ?"}
            </DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            {actionDialog?.action === "suspend"
              ? "L'utilisateur sera suspendu et ne pourra plus utiliser la plateforme. Le signalement sera marqué résolu."
              : "Le signalement sera marqué comme résolu."}
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionDialog(null)}>Annuler</Button>
            <Button variant="destructive"
              disabled={!!actionDialog && pending.has(actionDialog.id)}
              onClick={confirmAction}>
              {actionDialog && pending.has(actionDialog.id) && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Confirmer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminReports;
