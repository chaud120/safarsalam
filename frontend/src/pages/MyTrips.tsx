import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Star, CheckCircle, XCircle, Clock, Users, MessageCircle, Trash2, Edit, Navigation, MapPin, Loader2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import { currentUser } from "@/data/mockData";
import { getMesTrajetsConducteur, getMesReservationsPassager, annulerTrajet, modifierTrajet } from "@/services/apiTrajet";
import { rembourserReservation } from "@/services/apiPaiement";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

const peutDemarrer = (dateTrajet: string, heureDepart: string) => {
  const maintenant = new Date();
  const dateStr = new Date(dateTrajet).toISOString().split('T')[0];
  const departPrevu = new Date(`${dateStr}T${heureDepart}`);
  
  const diffMs = departPrevu.getTime() - maintenant.getTime();
  const uneHeureMs = 60 * 60 * 1000;

  return diffMs <= uneHeureMs;
};

const MyTrips = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [tab, setTab] = useState<"driver" | "passenger">("driver");
  
  const [reservations, setReservations] = useState<any[]>([]);
  const [trips, setTrips] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefunding, setIsRefunding] = useState(false);

  const [cancelTripDialog, setCancelTripDialog] = useState<string | null>(null);
  const [cancelTripReason, setCancelTripReason] = useState("");
  const [cancelResDialog, setCancelResDialog] = useState<any | null>(null);
  const [editTripDialog, setEditTripDialog] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState("");
  const [editSeats, setEditSeats] = useState("");
  const [editTime, setEditTime] = useState("");

  useEffect(() => {
    const loadData = async () => {
      const userId = user?.id || currentUser.id;

      setIsLoading(true);
      try {
        if (tab === "driver") {
          const data = await getMesTrajetsConducteur(userId);
          setTrips(data);
        } else {
          const data = await getMesReservationsPassager(userId);
          setReservations(data);
        }
      } catch (error) {
        toast({
          title: "Erreur",
          description: "Impossible de récupérer vos trajets.",
          variant: "destructive",
        });
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [tab, toast]);

  const driverTrips = trips.filter(t => t.statut !== 'annule');
  const passengerReservations = reservations;

  const cancelTrip = async (id: string) => {
    try {
      await annulerTrajet(id, cancelTripReason);
      setTrips(prev => prev.filter(t => t.id !== id));
      setCancelTripDialog(null);
      setCancelTripReason("");
      toast({ title: "Trajet annulé et supprimé définitivement" });
    } catch (error) {
      toast({ 
        title: "Erreur", 
        description: "Impossible de supprimer le trajet.", 
        variant: "destructive" 
      });
    }
  };

  const cancelReservation = async (id: string) => {
    setIsRefunding(true);
    try {
      const response = await rembourserReservation(id);
      
      // Supprimer la réservation de la liste
      setReservations(prev => prev.filter(r => r.id !== id));
      setCancelResDialog(null);
      
      toast({
        title: "Remboursement effectué",
        description: `${response.rembourse} FDJ vous ont été remboursés. Un email de confirmation vous a été envoyé.`,
        variant: "default"
      });
    } catch (error) {
      toast({
        title: "Erreur",
        description: error instanceof Error ? error.message : "Impossible d'annuler cette réservation",
        variant: "destructive"
      });
    } finally {
      setIsRefunding(false);
    }
  };

  const openEditTrip = (id: string) => {
    const trip = trips.find(t => t.id === id);
    if (trip) {
      setEditPrice(trip.prix?.toString() || "");
      setEditSeats(trip.places?.toString() || "");
      setEditTime(trip.heure_depart || "");
      setEditTripDialog(id);
    }
  };

  const saveEditTrip = async () => {
    if (!editTripDialog) return;
    
    const updatedData = {
      prix: parseInt(editPrice),
      places: parseInt(editSeats),
      heure_depart: editTime,
    };

    try {
      await modifierTrajet(editTripDialog, updatedData);
      setTrips(prev => prev.map(t => t.id === editTripDialog ? {
        ...t,
        ...updatedData
      } : t));
      
      setEditTripDialog(null);
      toast({ title: "Trajet modifié avec succès" });
    } catch (error) {
      toast({ 
        title: "Erreur", 
        description: "Impossible de modifier le trajet.", 
        variant: "destructive" 
      });
    }
  };

  const tabs = [
    { key: "driver" as const, label: "Conducteur" },
    { key: "passenger" as const, label: "Passager" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-secondary">
      <Navbar />
      <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-6">
        <h1 className="text-2xl font-bold text-foreground mb-6">Mes trajets</h1>

        <div className="flex gap-1 bg-muted rounded-lg p-1 mb-6 w-fit">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-md text-sm font-semibold transition-colors ${tab === t.key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              {t.label}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary mb-2" />
            <p className="text-muted-foreground">Chargement de vos trajets...</p>
          </div>
        ) : (
          <>
            {tab === "driver" ? (
              <div className="space-y-6">
                {driverTrips.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-muted-foreground mb-4">Vous n'avez pas encore publié de trajet.</p>
                    <Link to="/publish"><Button className="rounded-full">Publier un trajet</Button></Link>
                  </div>
                ) : (
                  driverTrips.map(trip => (
                    <div
                      key={trip.id}
                      className="bg-card rounded-xl border border-border p-6 shadow-sm hover:shadow-lg hover:border-blue-300 hover:-translate-y-1 transition-all duration-200 cursor-pointer"
                      onClick={() => navigate(`/reservations?trip=${trip.id}`)}
                    >
                      <div className="flex items-center justify-between mb-4">
                        <div className="flex-1">
                          <h3 className="font-bold text-foreground text-lg hover:text-primary transition-colors">{trip.depart} → {trip.destination}</h3>
                          <p className="text-sm text-muted-foreground">
                            {new Date(trip.date_trajet).toLocaleDateString()} à {trip.heure_depart} • <span className="font-bold text-primary">{trip.prix} FDJ</span>
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                            <span className={`text-xs font-bold px-3 py-1 rounded-full ${
                              trip.statut === "active" ? "bg-green-100 text-green-700" : 
                              trip.statut === "termine" ? "bg-blue-100 text-blue-700" : 
                              "bg-red-100 text-red-700"
                            }`}>
                              {trip.statut === 'active' ? 'Ouvert' : trip.statut.charAt(0).toUpperCase() + trip.statut.slice(1)}
                            </span>

                            {trip.statut === "active" && peutDemarrer(trip.date_trajet, trip.heure_depart) && (
                              <Button 
                                size="sm" 
                                className="rounded-full gap-1 h-8 px-4" 
                                onClick={() => navigate(`/trip-live/${trip.id}?role=driver`)}
                              >
                                <Navigation className="w-3.5 h-3.5" /> Démarrer
                              </Button>
                            )}
                          </div>
                      </div>

                      <div className="flex items-center gap-4 text-sm text-muted-foreground mb-4">
                        <span className="flex items-center gap-1"><Users className="w-4 h-4" /> {trip.places} places</span>
                        <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {trip.heure_depart}</span>
                      </div>

                      <div className="flex gap-2 mt-4 border-t pt-4">
                        <Button variant="outline" size="sm" className="rounded-full gap-1" onClick={(e) => { e.stopPropagation(); openEditTrip(trip.id); }}>
                          <Edit className="w-3.5 h-3.5" /> Modifier
                        </Button>
                        <Button variant="outline" size="sm" className="rounded-full text-destructive border-destructive hover:bg-destructive/10 gap-1" onClick={(e) => { e.stopPropagation(); setCancelTripDialog(trip.id); }}>
                          <Trash2 className="w-3.5 h-3.5" /> Annuler
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            ) : (
              <div className="space-y-4">
                {passengerReservations.length === 0 ? (
                  <div className="text-center py-12">
                    <p className="text-muted-foreground mb-4">Aucune réservation pour le moment.</p>
                    <Link to="/search"><Button className="rounded-full">Rechercher un trajet</Button></Link>
                  </div>
                ) : (
                  passengerReservations.map(r => (
                    <div key={r.id} className="bg-card rounded-xl border border-border p-5">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-bold text-foreground">{r.depart} → {r.destination}</h3>
                          <p className="text-sm text-muted-foreground">{new Date(r.date_trajet).toLocaleDateString()} à {r.heure_depart}</p>
                        </div>
                        <div className="text-right flex flex-col items-end gap-2">
                          <p className="font-bold text-foreground">{r.prix} FDJ</p>
                          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
                            r.statut === "accepte" ? "bg-green-100 text-green-700" : 
                            r.statut === "en_attente" ? "bg-yellow-100 text-yellow-700" : 
                            "bg-red-100 text-red-700"
                          }`}>
                            {r.statut === "accepte" ? "Confirmé" : r.statut.replace('_', ' ')}
                          </span>

                          {r.statut === "accepte" && (
                            <Button 
                              size="sm" 
                              variant="ghost" 
                              className="text-primary hover:bg-primary/10 rounded-full h-8 px-3 gap-1" 
                              onClick={() => navigate(`/trip-live/${r.trajet_id}?role=passenger`)}
                            >
                              <Navigation className="w-3.5 h-3.5" /> Suivre
                            </Button>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2 mt-4">
                        {r.statut !== "annule" && (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="rounded-full text-destructive border-destructive hover:bg-destructive/10 gap-1" 
                            onClick={() => setCancelResDialog(r)}
                          >
                            <XCircle className="w-3.5 h-3.5" /> Annuler
                          </Button>
                        )}
                        {r.statut === "accepte" && new Date(r.date_trajet) < new Date() && (
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="rounded-full gap-1" 
                            onClick={() => navigate(`/review/${r.trajet_id}/${r.conducteur_id}`)}
                          >
                            <Star className="w-3.5 h-3.5" /> Évaluer
                          </Button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </div>

      {/* Dialog Annulation Trajet (Conducteur) */}
      <Dialog open={!!cancelTripDialog} onOpenChange={() => setCancelTripDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Annuler ce trajet ?</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground mb-4">Toutes les réservations associées seront annulées et les passagers seront remboursés.</p>
          
          <div className="space-y-2">
            <label className="text-sm font-medium">Raison de l'annulation (obligatoire)</label>
            <Input
              placeholder="Expliquez pourquoi vous annulez ce trajet..."
              value={cancelTripReason}
              onChange={(e) => setCancelTripReason(e.target.value)}
              className="w-full"
            />
          </div>
          
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => { setCancelTripDialog(null); setCancelTripReason(""); }}>Retour</Button>
            <Button 
              variant="destructive" 
              onClick={() => cancelTripDialog && cancelTripReason.trim() && cancelTrip(cancelTripDialog)}
              disabled={!cancelTripReason.trim()}
            >
              Confirmer l'annulation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Annulation Réservation (Passager) - MIS À JOUR */}
      <Dialog open={!!cancelResDialog} onOpenChange={() => setCancelResDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {cancelResDialog?.statut === "en_attente" ? "Retirer votre demande ?" : "Annuler votre réservation ?"}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-3 text-sm text-muted-foreground">
            {cancelResDialog?.statut === "en_attente" ? (
              <p>Vous êtes sur le point d'annuler votre demande. Aucune place n'a encore été réservée.</p>
            ) : (
              <p>En annulant, votre place sera libérée pour d'autres passagers.</p>
            )}
            
            <div className="bg-blue-50 p-3 rounded-lg border border-blue-100 text-blue-800">
              <p className="font-semibold flex items-center gap-2">
                <CheckCircle className="w-4 h-4" /> Remboursement automatique
              </p>
              <p className="text-xs mt-1">
                Un email vous sera envoyé pour confirmer le remboursement de vos {cancelResDialog?.prix} FDJ sur votre compte.
              </p>
            </div>
          </div>

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setCancelResDialog(null)} disabled={isRefunding}>Retour</Button>
            <Button 
              variant="destructive" 
              onClick={() => cancelResDialog && cancelReservation(cancelResDialog.id)}
              disabled={isRefunding}
            >
              {isRefunding ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Traitement en cours...
                </>
              ) : (
                cancelResDialog?.statut === "en_attente" ? "Confirmer le retrait" : "Annuler et être remboursé"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Edition Trajet */}
      <Dialog open={!!editTripDialog} onOpenChange={() => setEditTripDialog(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Modifier le trajet</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-sm font-medium text-foreground">Prix (FDJ)</label>
              <Input type="number" value={editPrice} onChange={e => setEditPrice(e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Nombre de places</label>
              <Input type="number" value={editSeats} onChange={e => setEditSeats(e.target.value)} min={1} max={8} />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground">Heure de départ</label>
              <Input type="time" value={editTime} onChange={e => setEditTime(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditTripDialog(null)}>Annuler</Button>
            <Button onClick={saveEditTrip}>Enregistrer</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default MyTrips;