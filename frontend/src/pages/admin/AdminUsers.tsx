import { useState, useEffect } from "react";
import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, Ban, CheckCircle, Trash2, Eye, Phone, Star, Users, Mail, Loader2, ChevronDown } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";
import { fetchAdminUsers, suspendAdminUser, deleteAdminUser } from "@/services/apiAdmin";

interface AdminUser {
  id: string;
  nom: string;
  prenom: string;
  email: string;
  telephone: string;
  verifie: number;
  super_conducteur: number;
  suspendu: number;
  date_inscription: string;
  nombre_trajets: number;
  note_moyenne: number;
}

type FilterType = "all" | "active" | "suspended" | "verified" | "superDriver";

const PAGE_SIZE = 5;

const AdminUsers = () => {
  const { toast } = useToast();
  const [search, setSearch]           = useState("");
  const [filter, setFilter]           = useState<FilterType>("all");
  const [users, setUsers]             = useState<AdminUser[]>([]);
  const [loading, setLoading]         = useState(true);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [deleteDialog, setDeleteDialog] = useState<string | null>(null);
  const [detailDialog, setDetailDialog] = useState<string | null>(null);
  const [suspendDialog, setSuspendDialog] = useState<string | null>(null);
  const [suspendReason, setSuspendReason] = useState("");

  // ── Chargement initial ──────────────────────────────────────────
  useEffect(() => {
    fetchAdminUsers()
      .then(res => {
        if (res.success) setUsers(res.data);
        else toast({ title: "Erreur de chargement", variant: "destructive" });
      })
      .catch(() => toast({ title: "Impossible de contacter le serveur", variant: "destructive" }))
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Réinitialiser la pagination quand filtre ou recherche change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filter, search]);

  // ── Liste filtrée (complète) ────────────────────────────────────
  const filtered = users
    .filter(u => {
      if (filter === "active")      return u.suspendu === 0;
      if (filter === "suspended")   return u.suspendu === 1;
      if (filter === "verified")    return u.verifie === 1;
      if (filter === "superDriver") return u.note_moyenne > 4;
      return true;
    })
    .filter(u =>
      `${u.prenom} ${u.nom}`.toLowerCase().includes(search.toLowerCase()) ||
      u.email.toLowerCase().includes(search.toLowerCase())
    );

  // ── Tranche visible ─────────────────────────────────────────────
  const visible    = filtered.slice(0, visibleCount);
  const hasMore    = visibleCount < filtered.length;
  const remaining  = filtered.length - visibleCount;

  // ── Actions ─────────────────────────────────────────────────────
  const toggleSuspend = (id: string) => {
    const user = users.find(u => u.id === id);
    // Si l'utilisateur est déjà suspendu, réactiver sans raison
    if (user?.suspendu === 1) {
      confirmSuspend(id, "");
    } else {
      // Sinon, ouvrir la modale de suspension
      setSuspendDialog(id);
      setSuspendReason("");
    }
  };

  const confirmSuspend = async (id: string, reason: string) => {
    const user = users.find(u => u.id === id);
    try {
      const res = await suspendAdminUser(id);
      if (res.success) {
        setUsers(prev => prev.map(u =>
          u.id === id ? { ...u, suspendu: res.data.suspendu } : u
        ));
        toast({
          title: res.data.suspendu === 1 ? "Utilisateur suspendu" : "Utilisateur réactivé",
          description: `${user?.prenom} ${user?.nom}`,
        });
        setSuspendDialog(null);
        setSuspendReason("");
      }
    } catch {
      toast({ title: "Erreur", variant: "destructive" });
    }
  };

  const deleteUser = async (id: string) => {
    const user = users.find(u => u.id === id);
    try {
      const res = await deleteAdminUser(id);
      if (res.success) {
        setUsers(prev => prev.filter(u => u.id !== id));
        setDeleteDialog(null);
        toast({
          title: "Utilisateur supprimé",
          description: `${user?.prenom} ${user?.nom}`,
          variant: "destructive",
        });
      }
    } catch {
      toast({ title: "Erreur lors de la suppression", variant: "destructive" });
    }
  };

  const selectedUser = detailDialog ? users.find(u => u.id === detailDialog) : null;

  const filterCounts: Record<string, number> = {
    all:         users.length,
    active:      users.filter(u => u.suspendu === 0).length,
    suspended:   users.filter(u => u.suspendu === 1).length,
    verified:    users.filter(u => u.verifie === 1).length,
    superDriver: users.filter(u => u.note_moyenne > 4).length,
  };

  // ── Rendu ───────────────────────────────────────────────────────
  return (
    <AdminLayout>
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-foreground">Utilisateurs</h1>
            <p className="text-muted-foreground mt-1">
              {filtered.length} utilisateur(s) · {users.filter(u => u.suspendu === 1).length} suspendu(s)
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            {(["all", "active", "suspended", "verified", "superDriver"] as FilterType[]).map(f => {
              const labels: Record<string, string> = {
                all: "Tous", active: "Actifs", suspended: "Suspendus",
                verified: "Vérifiés", superDriver: "Note >4",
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
                placeholder="Rechercher par nom ou email..."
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
              <p className="text-center text-muted-foreground py-12">Aucun utilisateur trouvé</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Utilisateur</TableHead>
                    <TableHead>Téléphone</TableHead>
                    <TableHead>Note</TableHead>
                    <TableHead>Trajets</TableHead>
                    <TableHead>Inscrit le</TableHead>
                    <TableHead>Statut</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map(u => {
                    const fullName = `${u.prenom} ${u.nom}`;
                    const ini = `${u.prenom[0]}${u.nom[0]}`.toUpperCase();
                    return (
                      <TableRow key={u.id} className={u.suspendu === 1 ? "opacity-50 bg-destructive/5" : ""}>
                        <TableCell>
                          <div className="flex items-center gap-3">
                            <Avatar className="w-9 h-9">
                              <AvatarFallback className="bg-primary/10 text-primary text-xs font-bold">{ini}</AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-medium text-foreground text-sm">{fullName}</p>
                              <p className="text-xs text-muted-foreground">{u.email}</p>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">{u.telephone}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 fill-primary text-primary" />
                            <span className="text-sm font-medium">{u.note_moyenne}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm">{u.nombre_trajets}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(u.date_inscription).toLocaleDateString("fr-FR")}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1 flex-wrap">
                            {u.verifie === 1 && <Badge variant="secondary" className="text-[10px]">Vérifié</Badge>}
                            {u.super_conducteur === 1 && <Badge className="text-[10px] bg-primary/10 text-primary border-0">Super</Badge>}
                            {u.note_moyenne > 4 && <Badge className="text-[10px] bg-yellow-100 text-yellow-800 border-0">Top Rated</Badge>}
                            {u.suspendu === 1 && <Badge variant="destructive" className="text-[10px]">Suspendu</Badge>}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1 justify-end">
                            <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full"
                              onClick={() => setDetailDialog(u.id)}>
                              <Eye className="w-3.5 h-3.5" />
                            </Button>
                            <Button size="icon" variant={u.suspendu === 1 ? "outline" : "ghost"}
                              className="h-8 w-8 rounded-full" onClick={() => toggleSuspend(u.id)}>
                              {u.suspendu === 1
                                ? <CheckCircle className="w-3.5 h-3.5 text-green-600" />
                                : <Ban className="w-3.5 h-3.5 text-yellow-600" />}
                            </Button>
                            <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full text-destructive"
                              onClick={() => setDeleteDialog(u.id)}>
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

          {/* ── Bouton Afficher plus ── */}
          {!loading && hasMore && (
            <CardFooter className="justify-center pt-0 pb-4">
              <Button
                variant="outline"
                className="rounded-full gap-2 text-sm"
                onClick={() => setVisibleCount(prev => prev + PAGE_SIZE)}
              >
                <ChevronDown className="w-4 h-4" />
                Afficher plus
                <span className="text-muted-foreground text-xs">({remaining} restant{remaining > 1 ? "s" : ""})</span>
              </Button>
            </CardFooter>
          )}

          {/* ── Message tout affiché ── */}
          {!loading && !hasMore && filtered.length > PAGE_SIZE && (
            <CardFooter className="justify-center pt-0 pb-4">
              <p className="text-xs text-muted-foreground">Tous les utilisateurs sont affichés</p>
            </CardFooter>
          )}
        </Card>
      </div>

      {/* ── Dialog suppression ── */}
      <Dialog open={!!deleteDialog} onOpenChange={() => setDeleteDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Supprimer cet utilisateur ?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">
            Cette action est irréversible. L'utilisateur et toutes ses données seront supprimés.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialog(null)}>Annuler</Button>
            <Button variant="destructive" onClick={() => deleteDialog && deleteUser(deleteDialog)}>Supprimer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Dialog détail ── */}
      <Dialog open={!!detailDialog} onOpenChange={() => setDetailDialog(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Détails utilisateur</DialogTitle></DialogHeader>
          {selectedUser && (
            <div className="space-y-5">
              <div className="flex items-center gap-4">
                <Avatar className="w-16 h-16">
                  <AvatarFallback className="bg-primary/10 text-primary font-bold text-xl">
                    {`${selectedUser.prenom[0]}${selectedUser.nom[0]}`.toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <h3 className="text-lg font-bold text-foreground">{selectedUser.prenom} {selectedUser.nom}</h3>
                  <div className="flex items-center gap-2 mt-1 flex-wrap">
                    {selectedUser.verifie === 1 && <Badge className="text-xs bg-primary/10 text-primary border-0">Vérifié</Badge>}
                    {selectedUser.super_conducteur === 1 && <Badge className="text-xs bg-primary/10 text-primary border-0">Super Conducteur</Badge>}
                    {selectedUser.note_moyenne > 4 && <Badge className="text-xs bg-yellow-100 text-yellow-800 border-0">Top Rated</Badge>}
                    {selectedUser.suspendu === 1 && <Badge variant="destructive" className="text-xs">Suspendu</Badge>}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-secondary rounded-xl p-3 text-center">
                  <Star className="w-4 h-4 fill-primary text-primary mx-auto mb-1" />
                  <p className="text-lg font-bold text-foreground">{selectedUser.note_moyenne}</p>
                  <p className="text-[10px] text-muted-foreground">Note moyenne</p>
                </div>
                <div className="bg-secondary rounded-xl p-3 text-center">
                  <Users className="w-4 h-4 text-primary mx-auto mb-1" />
                  <p className="text-lg font-bold text-foreground">{selectedUser.nombre_trajets}</p>
                  <p className="text-[10px] text-muted-foreground">Trajets</p>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary">
                  <Mail className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-foreground">{selectedUser.email}</span>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-lg bg-secondary">
                  <Phone className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm text-foreground">{selectedUser.telephone}</span>
                </div>
              </div>

              <DialogFooter className="pt-4">
                <Button variant="outline" onClick={() => setDetailDialog(null)}>Fermer</Button>
                <Button 
                  variant={selectedUser.suspendu === 1 ? "outline" : "destructive"}
                  onClick={() => { setDetailDialog(null); setSuspendDialog(selectedUser.id); setSuspendReason(""); }}>
                  {selectedUser.suspendu === 1 ? "Réactiver" : "Suspendre"}
                </Button>
                <Button 
                  variant="destructive" 
                  onClick={() => { setDetailDialog(null); setDeleteDialog(selectedUser.id); }}>
                  Supprimer
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Dialog suspension ── */}
      <Dialog open={!!suspendDialog} onOpenChange={() => setSuspendDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Suspension d'utilisateur</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Veuillez entrer la raison de la suspension de cet utilisateur. Cette raison sera envoyée à l'utilisateur par email.
            </p>
            <div className="space-y-2">
              <label className="text-sm font-medium">Raison de la suspension</label>
              <Input
                placeholder="Ex: Utilisateur non-vérifiéé, comportement abusif, etc."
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
    </AdminLayout>
  );
};

export default AdminUsers;
