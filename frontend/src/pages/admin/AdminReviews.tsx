import { useState, useEffect } from "react";
import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Search, Trash2, Eye, EyeOff, CheckCircle,
  Star, ThumbsUp, ThumbsDown, Loader2, AlertCircle,
  ChevronDown, ChevronUp,
} from "lucide-react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";

// ─── Types ────────────────────────────────────────────────────────────────────

type ReviewType   = "passenger_to_driver" | "conductor_to_passenger";
type ReviewFilter = "all" | "visible" | "hidden" | "high" | "low";

interface Review {
  id: string;
  rating: number;
  comment: string | null;
  type: ReviewType;
  createdAt: string;
  hidden: boolean;
  approved: boolean;
  fromUser: { id: string; name: string };
  toUser:   { id: string; name: string };
  trajet: { id: string; depart: string; destination: string } | null;
}

const API       = import.meta.env.VITE_API_URL ?? "/api";
const PAGE_SIZE = 5;

const getToken = () =>
  localStorage.getItem("token") ??
  localStorage.getItem("authToken") ??
  localStorage.getItem("jwt") ??
  "";

// ─── Composant ────────────────────────────────────────────────────────────────

const AdminReviews = () => {
  const { toast } = useToast();

  const [reviews,      setReviews]      = useState<Review[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [error,        setError]        = useState<string | null>(null);
  const [search,       setSearch]       = useState("");
  const [filter,       setFilter]       = useState<ReviewFilter>("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [deleteDialog, setDeleteDialog] = useState<string | null>(null);
  const [pending,      setPending]      = useState<Set<string>>(new Set());

  // ── Chargement ──────────────────────────────────────────────────────────────
  useEffect(() => { fetchReviews(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Réinitialise la pagination quand filtre ou recherche change
  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [filter, search]);

  const fetchReviews = async () => {
    setLoading(true); setError(null);
    try {
      const res  = await fetch(`${API}/admin/reviews`, { headers: { Authorization: `Bearer ${getToken()}` } });
      const json = await res.json();
      if (!json.success) throw new Error(json.message ?? "Erreur serveur");
      setReviews(json.data);
    } catch (err: any) {
      setError(err.message ?? "Impossible de charger les avis");
    } finally {
      setLoading(false);
    }
  };

  const markPending   = (id: string) => setPending(p => new Set(p).add(id));
  const unmarkPending = (id: string) => setPending(p => { const s = new Set(p); s.delete(id); return s; });

  // ── Actions ─────────────────────────────────────────────────────────────────
  const toggleHide = async (id: string) => {
    markPending(id);
    try {
      const res  = await fetch(`${API}/admin/reviews/${id}/hide`, { method: "PUT", headers: { Authorization: `Bearer ${getToken()}` } });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setReviews(prev => prev.map(r => r.id === id ? { ...r, hidden: json.data.hidden } : r));
      toast({ title: json.data.hidden ? "Avis masqué" : "Avis restauré" });
    } catch (err: any) {
      toast({ title: "Erreur", description: err.message, variant: "destructive" });
    } finally { unmarkPending(id); }
  };

  const approveReview = async (id: string) => {
    markPending(id);
    try {
      const res  = await fetch(`${API}/admin/reviews/${id}/approve`, { method: "PUT", headers: { Authorization: `Bearer ${getToken()}` } });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setReviews(prev => prev.map(r => r.id === id ? { ...r, approved: true } : r));
      toast({ title: "Avis approuvé" });
    } catch (err: any) {
      toast({ title: "Erreur", description: err.message, variant: "destructive" });
    } finally { unmarkPending(id); }
  };

  const deleteReview = async (id: string) => {
    markPending(id);
    try {
      const res  = await fetch(`${API}/admin/reviews/${id}`, { method: "DELETE", headers: { Authorization: `Bearer ${getToken()}` } });
      const json = await res.json();
      if (!json.success) throw new Error(json.message);
      setReviews(prev => prev.filter(r => r.id !== id));
      setDeleteDialog(null);
      toast({ title: "Avis supprimé", variant: "destructive" });
    } catch (err: any) {
      toast({ title: "Erreur", description: err.message, variant: "destructive" });
    } finally { unmarkPending(id); }
  };

  // ── Filtrage ─────────────────────────────────────────────────────────────────
  const filtered = reviews
    .filter(r => {
      if (filter === "visible") return !r.hidden;
      if (filter === "hidden")  return  r.hidden;
      if (filter === "high")    return  r.rating >= 4;
      if (filter === "low")     return  r.rating <= 2;
      return true;
    })
    .filter(r => {
      const q = search.toLowerCase();
      return (
        (r.comment ?? "").toLowerCase().includes(q) ||
        r.fromUser.name.toLowerCase().includes(q) ||
        r.toUser.name.toLowerCase().includes(q)
      );
    });

  const visible   = filtered.slice(0, visibleCount);
  const hasMore   = visibleCount < filtered.length;
  const remaining = filtered.length - visibleCount;

  const avgRating = reviews.length
    ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
    : "0";

  const filters: { key: ReviewFilter; label: string }[] = [
    { key: "all",     label: "Tous"     },
    { key: "visible", label: "Visibles" },
    { key: "hidden",  label: "Masqués"  },
    { key: "high",    label: "≥ 4 ⭐"   },
    { key: "low",     label: "≤ 2 ⭐"   },
  ];

  // ── Rendu ────────────────────────────────────────────────────────────────────
  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">

        {/* En-tête */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-foreground">Modération des avis</h1>
            <p className="text-muted-foreground mt-1">
              {reviews.length} avis · Moyenne {avgRating}/5 ·{" "}
              {reviews.filter(r => !r.approved && !r.hidden).length} en attente
            </p>
          </div>
          <div className="flex gap-3">
            <div className="bg-card border border-border rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-foreground">{avgRating}</p>
              <div className="flex items-center gap-0.5 justify-center mt-1">
                {[1,2,3,4,5].map(i => (
                  <Star key={i} className={`w-3 h-3 ${i <= Math.round(Number(avgRating)) ? "fill-primary text-primary" : "text-muted-foreground/20"}`} />
                ))}
              </div>
            </div>
            <div className="bg-card border border-border rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-green-600">{reviews.filter(r => r.rating >= 4).length}</p>
              <p className="text-[10px] text-muted-foreground flex items-center gap-1 justify-center">
                <ThumbsUp className="w-3 h-3" /> Positifs
              </p>
            </div>
            <div className="bg-card border border-border rounded-xl p-3 text-center">
              <p className="text-2xl font-bold text-destructive">{reviews.filter(r => r.rating <= 2).length}</p>
              <p className="text-[10px] text-muted-foreground flex items-center gap-1 justify-center">
                <ThumbsDown className="w-3 h-3" /> Négatifs
              </p>
            </div>
          </div>
        </div>

        {/* Filtres */}
        <div className="flex gap-1 flex-wrap">
          {filters.map(f => (
            <Button key={f.key} size="sm"
              variant={filter === f.key ? "default" : "outline"}
              className="rounded-full text-xs"
              onClick={() => setFilter(f.key)}>
              {f.label}
            </Button>
          ))}
        </div>

        {/* Carte principale */}
        <Card>
          <CardHeader>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher par contenu ou utilisateur..."
                className="pl-10"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </CardHeader>

          <CardContent className="space-y-3">
            {loading && (
              <div className="flex items-center justify-center py-16 text-muted-foreground gap-2">
                <Loader2 className="w-5 h-5 animate-spin" /><span>Chargement des avis…</span>
              </div>
            )}
            {!loading && error && (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-destructive">
                <AlertCircle className="w-8 h-8" />
                <p className="text-sm">{error}</p>
                <Button size="sm" variant="outline" onClick={fetchReviews}>Réessayer</Button>
              </div>
            )}
            {!loading && !error && filtered.length === 0 && (
              <p className="text-center py-16 text-muted-foreground text-sm">Aucun avis trouvé.</p>
            )}

            {!loading && !error && visible.map(r => {
              const fromIni = r.fromUser.name.split(" ").map(n => n[0]).join("");
              const busy    = pending.has(r.id);
              return (
                <div key={r.id}
                  className={`p-4 rounded-xl border border-border transition-opacity ${r.hidden ? "opacity-40" : ""}`}>
                  <div className="flex items-start gap-4">
                    <Avatar className="w-10 h-10 shrink-0">
                      <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">{fromIni}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <span className="font-semibold text-sm text-foreground">{r.fromUser.name}</span>
                        <span className="text-muted-foreground text-xs">→</span>
                        <span className="font-semibold text-sm text-foreground">{r.toUser.name}</span>
                        <Badge variant="secondary" className="text-[10px]">
                          {r.type === "passenger_to_driver" ? "P → C" : "C → P"}
                        </Badge>
                        {r.approved && <Badge className="text-[10px] bg-green-100 text-green-800 border-0">Approuvé</Badge>}
                        {r.hidden   && <Badge variant="outline" className="text-[10px]">Masqué</Badge>}
                      </div>
                      <div className="flex items-center gap-0.5 mb-2">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className={`w-3.5 h-3.5 ${i < r.rating ? "text-yellow-500 fill-yellow-500" : "text-muted-foreground/20"}`} />
                        ))}
                        <span className="text-xs text-muted-foreground ml-1">{r.rating}/5</span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {r.comment ?? <em>Aucun commentaire</em>}
                      </p>
                      <div className="flex items-center gap-3 mt-1 flex-wrap">
                        {r.trajet && (
                          <span className="text-xs text-muted-foreground/60">
                            {r.trajet.depart} → {r.trajet.destination}
                          </span>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {new Date(r.createdAt).toLocaleDateString("fr-FR")}
                        </span>
                      </div>
                    </div>
                    <div className="flex gap-1 shrink-0">
                      {!r.approved && !r.hidden && (
                        <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full text-green-600"
                          disabled={busy} onClick={() => approveReview(r.id)} title="Approuver">
                          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4" />}
                        </Button>
                      )}
                      <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full"
                        disabled={busy} onClick={() => toggleHide(r.id)}
                        title={r.hidden ? "Afficher" : "Masquer"}>
                        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : r.hidden ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </Button>
                      <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full text-destructive"
                        disabled={busy} onClick={() => setDeleteDialog(r.id)} title="Supprimer">
                        <Trash2 className="w-4 h-4" />
                      </Button>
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
                <p className="text-xs text-muted-foreground">Tous les avis sont affichés</p>
              )}
            </CardFooter>
          )}
        </Card>
      </div>

      {/* Dialog suppression */}
      <Dialog open={!!deleteDialog} onOpenChange={() => setDeleteDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Supprimer cet avis ?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Ce commentaire sera définitivement supprimé.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialog(null)}>Annuler</Button>
            <Button variant="destructive"
              disabled={!!deleteDialog && pending.has(deleteDialog)}
              onClick={() => deleteDialog && deleteReview(deleteDialog)}>
              {deleteDialog && pending.has(deleteDialog) && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminReviews;
