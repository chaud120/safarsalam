import { useState, useEffect } from "react";
import AdminLayout from "@/components/AdminLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { UserPlus, Trash2, Loader2, Settings, Mail, CreditCard, Bell, Shield } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  fetchAdminSettings,
  createAdmin,
  deleteAdminAccount,
  fetchSystemSettings,
  updateSystemSettings,
  fetchMaintenanceStatus,
  setMaintenanceStatus,
} from "@/services/apiAdmin";

interface Admin {
  id: string;
  name: string;
  email: string;
  role: "super_admin" | "moderator" | "support";
  permissions: string[];
}

const permissionsList = [
  { key: "users",    label: "Gestion utilisateurs" },
  { key: "trips",    label: "Gestion trajets"       },
  { key: "reviews",  label: "Modération avis"       },
  { key: "reports",  label: "Gestion signalements"  },
  { key: "settings", label: "Paramètres"            },
];

const roleLabels: Record<string, string> = {
  super_admin: "Super Admin",
  moderator:   "Modérateur",
  support:     "Support",
};

const AdminSettings = () => {
  const { toast } = useToast();

  // Admin Management State
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [loading, setLoading] = useState(true);
  const [addDialog, setAddDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newRole, setNewRole] = useState<Admin["role"]>("support");
  const [newPerms, setNewPerms] = useState<string[]>([]);

  // System Settings State
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [registrationEnabled, setRegistrationEnabled] = useState(true);
  const [maxPassengers, setMaxPassengers] = useState(4);
  const [minRating, setMinRating] = useState(3.0);

  // Email Settings State
  const [smtpHost, setSmtpHost] = useState("");
  const [smtpPort, setSmtpPort] = useState(587);
  const [smtpUser, setSmtpUser] = useState("");
  const [smtpPass, setSmtpPass] = useState("");
  const [emailFrom, setEmailFrom] = useState("");

  // Payment Settings State
  const [paymentEnabled, setPaymentEnabled] = useState(false);
  const [commissionRate, setCommissionRate] = useState(10);
  const [minTripPrice, setMinTripPrice] = useState(5);
  const [maxTripPrice, setMaxTripPrice] = useState(100);

  // Notification Settings State
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);
  const [tripReminders, setTripReminders] = useState(true);
  const [reviewNotifications, setReviewNotifications] = useState(true);

  // ── Chargement initial ──────────────────────────────────────────
  useEffect(() => {
    setLoading(true);

    Promise.all([fetchAdminSettings(), fetchSystemSettings()])
      .then(([adminsRes, systemRes]) => {
        if (adminsRes.success) {
          setAdmins(adminsRes.data);
        } else {
          toast({ title: "Erreur de chargement des admins", variant: "destructive" });
        }

        if (systemRes.success) {
          const settings = systemRes.settings;
          setMaintenanceMode(settings.maintenanceMode ?? false);
          setRegistrationEnabled(settings.registrationEnabled ?? true);
          setMaxPassengers(settings.maxPassengers ?? 4);
          setMinRating(settings.minRating ?? 3.0);
          setEmailNotifications(settings.emailNotifications ?? true);
          setPushNotifications(settings.pushNotifications ?? true);
          setTripReminders(settings.tripReminders ?? true);
          setReviewNotifications(settings.reviewNotifications ?? true);
        } else {
          toast({ title: "Erreur de chargement des paramètres système", variant: "destructive" });
        }
      })
      .catch(() => {
        toast({ title: "Impossible de contacter le serveur", variant: "destructive" });
      })
      .finally(() => setLoading(false));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Admin Management Functions ──────────────────────────────────
  const handleAddAdmin = async () => {
    if (!newName || !newEmail) return;
    try {
      const res = await createAdmin({ name: newName, email: newEmail, role: newRole, permissions: newPerms });
      if (res.success) {
        setAdmins(prev => [...prev, res.data]);
        toast({ title: "Administrateur ajouté", description: newName });
        setAddDialog(false);
        setNewName(""); setNewEmail(""); setNewRole("support"); setNewPerms([]);
      } else {
        toast({ title: res.message || "Erreur lors de l'ajout", variant: "destructive" });
      }
    } catch {
      toast({ title: "Erreur réseau", variant: "destructive" });
    }
  };

  const handleDeleteAdmin = async (id: string) => {
    const admin = admins.find(a => a.id === id);
    try {
      const res = await deleteAdminAccount(id);
      if (res.success) {
        setAdmins(prev => prev.filter(a => a.id !== id));
        setDeleteDialog(null);
        toast({ title: "Administrateur supprimé", description: admin?.name, variant: "destructive" });
      } else {
        toast({ title: res.message || "Erreur lors de la suppression", variant: "destructive" });
      }
    } catch {
      toast({ title: "Erreur réseau", variant: "destructive" });
    }
  };

  const togglePerm = (perm: string) =>
    setNewPerms(prev => prev.includes(perm) ? prev.filter(p => p !== perm) : [...prev, perm]);

  // ── Settings Save Functions ─────────────────────────────────────
  const saveSystemSettings = async () => {
    try {
      const res = await updateSystemSettings({
        maintenanceMode,
        registrationEnabled,
        maxPassengers,
        minRating,
        emailNotifications,
        pushNotifications,
        tripReminders,
        reviewNotifications,
      });

      if (res.success) {
        toast({ title: "Paramètres système sauvegardés" });
      } else {
        toast({ title: "Échec de sauvegarde", description: res.message, variant: "destructive" });
      }
    } catch {
      toast({ title: "Erreur réseau", variant: "destructive" });
    }
  };

  const saveEmailSettings = () => {
    toast({ title: "Paramètres email sauvegardés" });
  };

  const savePaymentSettings = () => {
    toast({ title: "Paramètres paiement sauvegardés" });
  };

  const saveNotificationSettings = async () => {
    try {
      const res = await updateSystemSettings({
        emailNotifications,
        pushNotifications,
        tripReminders,
        reviewNotifications,
      });
      if (res.success) {
        toast({ title: "Paramètres notifications sauvegardés" });
      } else {
        toast({ title: "Échec de sauvegarde", description: res.message, variant: "destructive" });
      }
    } catch {
      toast({ title: "Erreur réseau", variant: "destructive" });
    }
  };

  // ── Rendu ───────────────────────────────────────────────────────
  return (
    <AdminLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-black text-foreground">Paramètres</h1>
          <p className="text-muted-foreground mt-1">Configuration générale du système</p>
        </div>

        <Tabs defaultValue="admins" className="space-y-6">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="admins" className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Admins
            </TabsTrigger>
            <TabsTrigger value="system" className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Système
            </TabsTrigger>
            <TabsTrigger value="email" className="flex items-center gap-2">
              <Mail className="w-4 h-4" />
              Email
            </TabsTrigger>
            <TabsTrigger value="payment" className="flex items-center gap-2">
              <CreditCard className="w-4 h-4" />
              Paiement
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="w-4 h-4" />
              Notifications
            </TabsTrigger>
          </TabsList>

          {/* ── Admin Management Tab ───────────────────────────────── */}
          <TabsContent value="admins" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>Rôles & Permissions</CardTitle>
                    <p className="text-sm text-muted-foreground">Gérez les accès administrateurs</p>
                  </div>
                  <Button className="rounded-full gap-2" onClick={() => setAddDialog(true)}>
                    <UserPlus className="w-4 h-4" /> Ajouter un admin
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex items-center justify-center py-12">
                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                    <span className="ml-2 text-muted-foreground">Chargement...</span>
                  </div>
                ) : admins.length === 0 ? (
                  <p className="text-center text-muted-foreground py-12">Aucun administrateur trouvé</p>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nom</TableHead>
                        <TableHead>Email</TableHead>
                        <TableHead>Rôle</TableHead>
                        <TableHead>Permissions</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {admins.map(a => (
                        <TableRow key={a.id}>
                          <TableCell className="font-medium">{a.name}</TableCell>
                          <TableCell>{a.email}</TableCell>
                          <TableCell>
                            <Badge className={`text-xs border-0 ${
                              a.role === "super_admin" ? "bg-primary/10 text-primary" :
                              a.role === "moderator"   ? "bg-blue-100 text-blue-800"  :
                                                         "bg-muted text-muted-foreground"
                            }`}>
                              {roleLabels[a.role] ?? a.role}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1 flex-wrap">
                              {(a.permissions ?? []).map(p => (
                                <Badge key={p} variant="secondary" className="text-xs">
                                  {permissionsList.find(pl => pl.key === p)?.label ?? p}
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell>
                            {a.role !== "super_admin" && (
                              <Button
                                size="sm"
                                variant="destructive"
                                className="rounded-full text-xs gap-1"
                                onClick={() => setDeleteDialog(a.id)}
                              >
                                <Trash2 className="w-3 h-3" /> Retirer
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── System Settings Tab ─────────────────────────────────── */}
          <TabsContent value="system" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Paramètres Système</CardTitle>
                <p className="text-sm text-muted-foreground">Configuration générale de l'application</p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor="maintenance">Mode Maintenance</Label>
                    <p className="text-sm text-muted-foreground">Désactiver l'accès utilisateur pendant la maintenance</p>
                  </div>
                  <Switch id="maintenance" checked={maintenanceMode} onCheckedChange={setMaintenanceMode} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor="registration">Inscriptions Ouvertes</Label>
                    <p className="text-sm text-muted-foreground">Permettre aux nouveaux utilisateurs de s'inscrire</p>
                  </div>
                  <Switch id="registration" checked={registrationEnabled} onCheckedChange={setRegistrationEnabled} />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="maxPassengers">Passagers Maximum par Trajet</Label>
                    <Input
                      id="maxPassengers"
                      type="number"
                      value={maxPassengers}
                      onChange={e => setMaxPassengers(Number(e.target.value))}
                      min={1}
                      max={10}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="minRating">Note Minimum pour Conducteurs</Label>
                    <Input
                      id="minRating"
                      type="number"
                      step="0.1"
                      value={minRating}
                      onChange={e => setMinRating(Number(e.target.value))}
                      min={0}
                      max={5}
                    />
                  </div>
                </div>

                <Button onClick={saveSystemSettings} className="w-full">Sauvegarder</Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Email Settings Tab ──────────────────────────────────── */}
          <TabsContent value="email" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Configuration Email</CardTitle>
                <p className="text-sm text-muted-foreground">Paramètres SMTP pour l'envoi d'emails</p>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="smtpHost">Serveur SMTP</Label>
                    <Input
                      id="smtpHost"
                      placeholder="smtp.gmail.com"
                      value={smtpHost}
                      onChange={e => setSmtpHost(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="smtpPort">Port SMTP</Label>
                    <Input
                      id="smtpPort"
                      type="number"
                      value={smtpPort}
                      onChange={e => setSmtpPort(Number(e.target.value))}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="smtpUser">Utilisateur SMTP</Label>
                    <Input
                      id="smtpUser"
                      placeholder="votre-email@gmail.com"
                      value={smtpUser}
                      onChange={e => setSmtpUser(e.target.value)}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="smtpPass">Mot de Passe</Label>
                    <Input
                      id="smtpPass"
                      type="password"
                      placeholder="••••••••"
                      value={smtpPass}
                      onChange={e => setSmtpPass(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="emailFrom">Adresse Expéditeur</Label>
                  <Input
                    id="emailFrom"
                    placeholder="noreply@votredomaine.com"
                    value={emailFrom}
                    onChange={e => setEmailFrom(e.target.value)}
                  />
                </div>

                <Button onClick={saveEmailSettings} className="w-full">Sauvegarder</Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Payment Settings Tab ────────────────────────────────── */}
          <TabsContent value="payment" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Paramètres de Paiement</CardTitle>
                <p className="text-sm text-muted-foreground">Configuration des paiements et commissions</p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor="paymentEnabled">Paiements Activés</Label>
                    <p className="text-sm text-muted-foreground">Activer le système de paiement intégré</p>
                  </div>
                  <Switch id="paymentEnabled" checked={paymentEnabled} onCheckedChange={setPaymentEnabled} />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="commissionRate">Taux de Commission (%)</Label>
                  <Input
                    id="commissionRate"
                    type="number"
                    value={commissionRate}
                    onChange={e => setCommissionRate(Number(e.target.value))}
                    min={0}
                    max={50}
                    disabled={!paymentEnabled}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="minTripPrice">Prix Minimum par Trajet (€)</Label>
                    <Input
                      id="minTripPrice"
                      type="number"
                      value={minTripPrice}
                      onChange={e => setMinTripPrice(Number(e.target.value))}
                      min={0}
                      disabled={!paymentEnabled}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="maxTripPrice">Prix Maximum par Trajet (€)</Label>
                    <Input
                      id="maxTripPrice"
                      type="number"
                      value={maxTripPrice}
                      onChange={e => setMaxTripPrice(Number(e.target.value))}
                      min={0}
                      disabled={!paymentEnabled}
                    />
                  </div>
                </div>

                <Button onClick={savePaymentSettings} disabled={!paymentEnabled} className="w-full">
                  Sauvegarder
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* ── Notification Settings Tab ───────────────────────────── */}
          <TabsContent value="notifications" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Paramètres de Notifications</CardTitle>
                <p className="text-sm text-muted-foreground">Configuration des notifications système</p>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor="emailNotif">Notifications Email</Label>
                    <p className="text-sm text-muted-foreground">Envoyer des notifications par email</p>
                  </div>
                  <Switch id="emailNotif" checked={emailNotifications} onCheckedChange={setEmailNotifications} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor="pushNotif">Notifications Push</Label>
                    <p className="text-sm text-muted-foreground">Envoyer des notifications push</p>
                  </div>
                  <Switch id="pushNotif" checked={pushNotifications} onCheckedChange={setPushNotifications} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor="tripReminders">Rappels de Trajet</Label>
                    <p className="text-sm text-muted-foreground">Rappeler les trajets aux utilisateurs</p>
                  </div>
                  <Switch id="tripReminders" checked={tripReminders} onCheckedChange={setTripReminders} />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor="reviewNotif">Notifications d'Avis</Label>
                    <p className="text-sm text-muted-foreground">Notifier les nouveaux avis</p>
                  </div>
                  <Switch id="reviewNotif" checked={reviewNotifications} onCheckedChange={setReviewNotifications} />
                </div>

                <Button onClick={saveNotificationSettings} className="w-full">Sauvegarder</Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* ── Dialog : Ajouter Admin ──────────────────────────────── */}
        <Dialog open={addDialog} onOpenChange={setAddDialog}>
          <DialogContent>
            <DialogHeader><DialogTitle>Ajouter un administrateur</DialogTitle></DialogHeader>
            <div className="space-y-4 pt-2">
              <Input
                placeholder="Nom complet"
                value={newName}
                onChange={e => setNewName(e.target.value)}
              />
              <Input
                placeholder="Email"
                type="email"
                value={newEmail}
                onChange={e => setNewEmail(e.target.value)}
              />
              <div>
                <label className="text-sm font-medium text-foreground">Rôle</label>
                <Select value={newRole} onValueChange={v => setNewRole(v as Admin["role"])}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="moderator">Modérateur</SelectItem>
                    <SelectItem value="support">Support</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Permissions</label>
                <div className="space-y-2">
                  {permissionsList.map(p => (
                    <div key={p.key} className="flex items-center gap-2">
                      <Checkbox
                        checked={newPerms.includes(p.key)}
                        onCheckedChange={() => togglePerm(p.key)}
                      />
                      <span className="text-sm text-foreground">{p.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setAddDialog(false)}>Annuler</Button>
              <Button onClick={handleAddAdmin} disabled={!newName || !newEmail}>Ajouter</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ── Dialog : Confirmer suppression Admin ────────────────── */}
        <Dialog open={!!deleteDialog} onOpenChange={() => setDeleteDialog(null)}>
          <DialogContent>
            <DialogHeader><DialogTitle>Retirer cet administrateur ?</DialogTitle></DialogHeader>
            <p className="text-sm text-muted-foreground">
              Cet utilisateur perdra ses accès d'administration.
            </p>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeleteDialog(null)}>Annuler</Button>
              <Button
                variant="destructive"
                onClick={() => deleteDialog && handleDeleteAdmin(deleteDialog)}
              >
                Retirer
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AdminLayout>
  );
};

export default AdminSettings;
