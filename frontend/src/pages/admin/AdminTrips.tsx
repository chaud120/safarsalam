import { useState, useEffect } from "react";
import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Ban, Eye, Trash2, MapPin, Calendar, Users, Clock, DollarSign, Loader2, CheckCircle, ChevronDown, ChevronUp } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { fetchAdminTrips, fetchAdminTripDetail, suspendAdminTrip, deleteAdminTrip } from "@/services/apiAdmin";

// ── Types ──────────────────────────────────────────────────
interface AdminTrip {
  id: string;
  depart: string;
  destination: string;
  date_trajet: string;
  heure_depart: string;
  prix: number;
  places: number;
  places_disponibles: number;
  statut: "active" | "termine" | "annule" | "complet";
  description: string | null;
  suspendu: number;
  conducteur_id: string;
  conducteur_nom: string;
  conducteur_note: number;
  conducteur_trajets: number;
  nombre_signalements: number;
}

interface AdminTripReservation {
  id: string;
  statut: "en_attente" | "accepte" | "refuse" | "annule";
  nombre_places: number;
  passager_nom: string;
  passager_id: string;
}

interface AdminTripDetail extends AdminTrip {
  reservations: AdminTripReservation[];
}

type TripFilter = "all" | "active" | "complet" | "annule" | "termine" | "suspendu" | "signale";

const statusLabels: Record<string, string> = {
  active: "Actif", termine: "Terminé", annule: "Annulé",
  complet: "Complet", suspendu: "Suspendu", signale: "Signalé",
};

const statusColors: Record<string, string> = {
  active:   "bg-green-100 text-green-800",
  termine:  "bg-muted text-muted-foreground",
  annule:   "bg-red-100 text-red-800",
  complet:  "bg-blue-100 text-blue-800",
  suspendu: "bg-yellow-100 text-yellow-800",
  signale:  "bg-orange-100 text-orange-800",
};

const reservationColors: Record<string, string> = {
  accepte: "bg-green-100 text-green-800", en_attente: "bg-yellow-100 text-yellow-800",
  refuse: "bg-red-100 text-red-800",      annule: "bg-red-100 text-red-800",
};

const reservationLabels: Record<string, string> = {
  accepte: "Accepté", en_attente: "En attente", refuse: "Refusé", annule: "Annulé",
};

const PAGE_SIZE = 5;

// ── Composant ──────────────────────────────────────────────
const AdminTrips = () => {
  const { toast } = useToast();
  const [search, setSearch]               = useState("");
  const [filter, setFilter]               = useState<TripFilter>("all");
  const [trips, setTrips]                 = useState<AdminTrip[]>([]);
  const [loading, setLoading]             = useState(true);
  const [visibleCount, setVisibleCount]   = useState(PAGE_SIZE);
  const [deleteDialog, setDeleteDialog]   = useState<string | null>(null);
  const [detailDialog, setDetailDialog]   = useState<string | null>(null);
  const [suspendDialog, setSuspendDialog] = useState<string | null>(null);
  const [suspendReason, setSuspendReason] = useState("");
  const [tripDetail, setTripDetail]       = useState<AdminTripDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    fetchAdminTrips()
      .then(res => {
        if (res.success) setTrips(res.data);
        else toast({ title: "Erreur de chargement", variant: "destructive" });
      })
      .catch(() => toast({ title: "Impossible de contacter le serveur", variant: "destructive" }))
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Réinitialise la pagination quand filtre ou recherche change
  useEffect(() => { setVisibleCount(PAGE_SIZE); }, [filter, search]);

  const openDetail = async (id: string) => {
    setDetailDialog(id);
    setDetailLoading(true);
    try {
      const res = await fetchAdminTripDetail(id);
      if (res.success) setTripDetail(res.data);
    } catch {
      toast({ title: "Erreur de chargement du détail", variant: "destructive" });
    } finally {
      setDetailLoading(false);
    }
  };

  const toggleSuspend = async (id: string) => {
    const trip = trips.find(t => t.id === id);
    // Si le trajet est déjà suspendu, réactiver sans raison
    if (trip?.suspendu === 1) {
      confirmSuspend(id, "");
    } else {
      // Sinon, ouvrir la modale de suspension
      setSuspendDialog(id);
      setSuspendReason("");
    }
  };

  const confirmSuspend = async (id: string, reason: string) => {
    const trip = trips.find(t => t.id === id);
    try {
      const res = await suspendAdminTrip(id);
      if (res.success) {
        setTrips(prev => prev.map(t => t.id === id ? { ...t, suspendu: res.data.suspendu } : t));
        if (tripDetail?.id === id) {
          setTripDetail(prev => prev ? { ...prev, suspendu: res.data.suspendu } : null);
        }
        toast({
          title: res.data.suspendu === 1 ? "Trajet suspendu" : "Trajet réactivé",
          description: `${trip?.depart} → ${trip?.destination}`,
        });
        setSuspendDialog(null);
        setSuspendReason("");
      }
    } catch {
      toast({ title: "Erreur", variant: "destructive" });
    }
  };

  const deleteTrip = async (id: string) => {
    const trip = trips.find(t => t.id === id);
    try {
      const res = await deleteAdminTrip(id);
      if (res.success) {
        setTrips(prev => prev.filter(t => t.id !== id));
        setDeleteDialog(null);
        toast({
          title: "Trajet supprimé",
          description: `${trip?.depart} → ${trip?.destination}`,
          variant: "destructive",
        });
      }
    } catch {
      toast({ title: "Erreur lors de la suppression", variant: "destructive" });
    }
  };

  const filtered = trips
    .filter(t => {
      if (filter === "active")   return t.statut === "active" && t.suspendu === 0;
      if (filter === "complet")  return t.statut === "complet";
      if (filter === "annule")   return t.statut === "annule";
      if (filter === "termine")  return t.statut === "termine";
      if (filter === "suspendu") return t.suspendu === 1;
      if (filter === "signale")  return t.nombre_signalements > 0;
      return true;
    })
    .filter(t =>
      t.depart.toLowerCase().includes(search.toLowerCase()) ||
      t.destination.toLowerCase().includes(search.toLowerCase()) ||
      t.conducteur_nom.toLowerCase().includes(search.toLowerCase())
    );

  const visible   = filtered.slice(0, visibleCount);
  const hasMore   = visibleCount < filtered.length;
  const remaining = filtered.length - visibleCount;

  const filterCounts: Record<string, number> = {
    all:      trips.length,
    active:   trips.filter(t => t.statut === "active" && t.suspendu === 0).length,
    complet:  trips.filter(t => t.statut === "complet").length,
    annule:   trips.filter(t => t.statut === "annule").length,
    termine:  trips.filter(t => t.statut === "termine").length,
    suspendu: trips.filter(t => t.suspendu === 1).length,
    signale:  trips.filter(t => t.nombre_signalements > 0).length,
  };

  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="text-3xl font-black text-foreground">Trajets</h1>
            <p className="text-muted-foreground mt-1">
              {filtered.length} trajet(s) · {filterCounts.suspendu} suspendu(s)
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            {(["all","active","complet","annule","termine","suspendu","signale"] as TripFilter[]).map(f => {
              const labels: Record<string, string> = {
                all: "Tous", active: "Actifs", complet: "Complets",
                annule: "Annulés", termine: "Terminés", suspendu: "Suspendus", signale: "Signalés",
              };
              return (
                <Button key={f} size="sm"
                  variant={filter === f ? "default" : "outline"}
                  className="rounded-full text-xs gap-1"
                  onClick={() => setFilter(f)}>
                  {labels[f]} <span className="opacity-70">({filterCounts[f]})</span>
                </Button>
              );
            })}
          </div>
        </div>

        {/* Table */}
        <Card>
          <CardHeader>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher par trajet ou conducteur..."
                className="pl-10"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>
          </CardHeader>

          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
                <span className="ml-2 text-muted-foreground">Chargement...</span>
              </div>
            ) : filtered.length === 0 ? (
              <p className="text-center text-muted-foreground py-12">Aucun trajet trouvé</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Trajet</TableHead>
                    <TableHead>Conducteur</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Prix</TableHead>
                    <TableHead>Places</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map(t => {
                    const displayStatus = t.suspendu === 1 ? "suspendu"
                      : t.nombre_signalements > 0 ? "signale"
                      : t.statut;
                    const ini = t.conducteur_nom.split(" ").map(n => n[0]).join("").toUpperCase();
                    return (
                      <TableRow key={t.id} className={t.suspendu === 1 ? "opacity-50 bg-yellow-50/50" : ""}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <MapPin className="w-3.5 h-3.5 text-primary" />
                            <span className="font-medium text-sm">{t.depart} → {t.destination}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Avatar className="w-6 h-6">
                              <AvatarFallback className="text-[10px] bg-primary/10 text-primary">{ini}</AvatarFallback>
                            </Avatar>
                            <span className="text-sm">{t.conducteur_nom}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {new Date(t.date_trajet).toLocaleDateString("fr-FR")}
                        </TableCell>
                        <TableCell className="text-sm font-medium">{t.prix.toLocaleString()} FDJ</TableCell>
                        <TableCell className="text-sm">{t.places_disponibles}/{t.places}</TableCell>
                        <TableCell>
                          <Badge className={`text-[10px] border-0 ${statusColors[displayStatus] || ""}`}>
                            {statusLabels[displayStatus] || displayStatus}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1 justify-end">
                            <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full"
                              onClick={() => openDetail(t.id)}>
                              <Eye className="w-3.5 h-3.5" />
                            </Button>
                            <Button size="icon" variant={t.suspendu === 1 ? "outline" : "ghost"}
                              className="h-8 w-8 rounded-full" onClick={() => toggleSuspend(t.id)}>
                              {t.suspendu === 1
                                ? <CheckCircle className="w-3.5 h-3.5 text-green-600" />
                                : <Ban className="w-3.5 h-3.5 text-yellow-600" />}
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full text-destructive"
                              onClick={() => setDeleteDialog(t.id)}>
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>

          {/* Afficher plus / moins */}
          {!loading && filtered.length > PAGE_SIZE && (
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
                <p className="text-xs text-muted-foreground">Tous les trajets sont affichés</p>
              )}
            </CardFooter>
          )}
        </Card>
      </div>

      {/* Dialog détail */}
      <Dialog open={!!detailDialog} onOpenChange={() => { setDetailDialog(null); setTripDetail(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Détails du trajet</DialogTitle></DialogHeader>
          {detailLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            </div>
          ) : tripDetail && (
            <div className="space-y-4">
              <div className="bg-secondary rounded-xl p-4">
                <div className="flex items-center gap-2 mb-3">
                  <MapPin className="w-4 h-4 text-primary" />
                  <span className="font-bold text-foreground">{tripDetail.depart} → {tripDetail.destination}</span>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="w-3.5 h-3.5" />
                    {new Date(tripDetail.date_trajet).toLocaleDateString("fr-FR")}
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Clock className="w-3.5 h-3.5" /> {tripDetail.heure_depart}
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Users className="w-3.5 h-3.5" /> {tripDetail.places_disponibles}/{tripDetail.places} places
                  </div>
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <DollarSign className="w-3.5 h-3.5" /> {tripDetail.prix.toLocaleString()} FDJ
                  </div>
                </div>
                {tripDetail.description && (
                  <p className="text-sm text-muted-foreground mt-3 pt-3 border-t border-border">
                    {tripDetail.description}
                  </p>
                )}
              </div>

              <div>
                <h4 className="text-sm font-semibold text-foreground mb-2">Conducteur</h4>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary">
                  <Avatar className="w-10 h-10">
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">
                      {tripDetail.conducteur_nom.split(" ").map(n => n[0]).join("").toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-medium text-foreground">{tripDetail.conducteur_nom}</p>
                    <p className="text-xs text-muted-foreground">
                      ⭐ {tripDetail.conducteur_note} · {tripDetail.conducteur_trajets} trajets
                    </p>
                  </div>
                </div>
              </div>

              {tripDetail.reservations.length > 0 && (
                <div>
                  <h4 className="text-sm font-semibold text-foreground mb-2">
                    Réservations ({tripDetail.reservations.length})
                  </h4>
                  <div className="space-y-2">
                    {tripDetail.reservations.map(r => (
                      <div key={r.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                        <div className="flex items-center gap-2">
                          <Avatar className="w-7 h-7">
                            <AvatarFallback className="text-[10px] bg-primary/10 text-primary">
                              {r.passager_nom.split(" ").map(n => n[0]).join("").toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                          <span className="text-sm text-foreground">{r.passager_nom}</span>
                        </div>
                        <Badge className={`text-[10px] border-0 ${reservationColors[r.statut] || ""}`}>
                          {reservationLabels[r.statut] || r.statut}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <Button
                  variant={tripDetail.suspendu === 1 ? "default" : "outline"}
                  className="flex-1 rounded-full gap-1"
                  onClick={() => { toggleSuspend(tripDetail.id); setDetailDialog(null); setTripDetail(null); }}>
                  {tripDetail.suspendu === 1
                    ? <><CheckCircle className="w-4 h-4" /> Réactiver</>
                    : <><Ban className="w-4 h-4" /> Suspendre</>}
                </Button>
                <Button variant="destructive" className="flex-1 rounded-full gap-1"
                  onClick={() => { setDetailDialog(null); setTripDetail(null); setDeleteDialog(tripDetail.id); }}>
                  <Trash2 className="w-4 h-4" /> Supprimer
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog suspension */}
      <Dialog open={!!suspendDialog} onOpenChange={() => setSuspendDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Suspension de trajet</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Veuillez entrer la raison de la suspension de ce trajet. Le conducteur sera notifié par email.
            </p>
            <div className="space-y-2">
              <label className="text-sm font-medium">Raison de la suspension</label>
              <Input
                placeholder="Ex: Informations incorrectes, signalements multiples, etc."
                value={suspendReason}
                onChange={(e) => setSuspendReason(e.target.value)}
                className="rounded-lg"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSuspendDialog(null)}>Annuler</Button>
            <Button 
              variant="destructive" 
              onClick={() => suspendDialog && confirmSuspend(suspendDialog, suspendReason)}
              disabled={!suspendReason.trim()}>
              Confirmer la suspension
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog suppression */}
      <Dialog open={!!deleteDialog} onOpenChange={() => setDeleteDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Supprimer ce trajet ?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">Ce trajet sera définitivement supprimé.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialog(null)}>Annuler</Button>
            <Button variant="destructive" onClick={() => deleteDialog && deleteTrip(deleteDialog)}>Supprimer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AdminLayout>
  );
};

export default AdminTrips;
