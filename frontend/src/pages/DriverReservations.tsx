import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { CheckCircle, XCircle, Star, MessageCircle, MapPin, Calendar, Users, Phone, Eye, Loader2, Info } from "lucide-react";
import Navbar from "@/components/Navbar";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"; // Ajout de AvatarImage
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
// Importation de tes services API
import { fetchDriverReservations, updateReservationStatus } from "@/services/apiReservation";
import { getAssetUrl } from "@/config";
import { useAuth } from "@/contexts/AuthContext";
import { ArrowLeft } from "lucide-react";
type FilterStatus = "toutes" | "en_attente" | "accepte" | "refuse" | "annule";

const DriverReservations = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [refuseDialog, setRefuseDialog] = useState<any | null>(null);
  const [refusalMotif, setRefusalMotif] = useState("");
  const [isSubmittingRefusal, setIsSubmittingRefusal] = useState(false);
  const { toast } = useToast();
  const [reservations, setReservations] = useState<any[]>([]);
  const [filter, setFilter] = useState<FilterStatus>("toutes");
  const [isLoading, setIsLoading] = useState(true);
  const [profileDialog, setProfileDialog] = useState<any | null>(null);
  const { user } = useAuth();

  // Configuration de l'URL de base pour les images (à adapter selon ton port backend)


  const driverId = user?.id;

  // Chargement des données au montage du composant
  useEffect(() => {
    if (driverId) {
      loadReservations();
    }
  }, [driverId]);

  const loadReservations = async () => {
    try {
      setIsLoading(true);
      const data = await fetchDriverReservations(driverId);
      setReservations(data);
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erreur",
        description: "Impossible de charger les demandes de réservation."
      });
    } finally {
      setIsLoading(false);
    }
  };
  const handleAction = async (id: string, action: "accepte") => {
  try {
    setIsLoading(true); // Optionnel: pour montrer un chargement global ou local
    await updateReservationStatus(id, action);
    
    // Mise à jour locale de l'état pour un feedback instantané
    setReservations(prev => 
      prev.map(r => r.id === id ? { ...r, statut: action } : r)
    );

    toast({
      title: "✅ Réservation acceptée",
      description: "Le passager a été informé et les places ont été mises à jour.",
    });
  } catch (error: any) {
    toast({
      variant: "destructive",
      title: "Erreur",
      description: error.message || "L'opération a échoué.",
    });
  } finally {
    setIsLoading(false);
  }
};

const handleConfirmRefusal = async () => {
  if (!refuseDialog) return;
  
  try {
    setIsSubmittingRefusal(true);
    // On envoie l'action 'refuse' AVEC le motif

    toast({
      title: "❌ Réservation refusée",
      description: "Le passager a été informé de votre motif.",
    });
    
    setRefuseDialog(null);
    setRefusalMotif("");
  } catch (error) {
    toast({
      variant: "destructive",
      title: "Erreur",
      description: "L'opération a échoué.",
    });
  } finally {
    setIsSubmittingRefusal(false);
  }
};

  const filteredReservations = filter === 'toutes'
    ? reservations
    : reservations.filter(r => r.statut === filter);

  const pendingCount = reservations.filter(r => r.statut === "en_attente").length;

  const statusConfig: Record<string, { label: string; class: string }> = {
    en_attente: { label: "En attente", class: "bg-yellow-100 text-yellow-800" },
    accepte: { label: "Accepté", class: "bg-green-100 text-green-800" },
    refuse: { label: "Refusé", class: "bg-destructive/10 text-destructive" },
    annule: { label: "Annulé", class: "bg-gray-100 text-gray-800" },
  };

  const handleBack = () => {
    const params = new URLSearchParams(location.search);
    const referer = params.get('referer');
    
    if (referer === 'notification' || referer === 'email') {
      navigate(-1);
    } else if (referer === 'mytrips' || location.state?.from === 'mytrips') {
      navigate('/my-trips');
    } else {
      navigate(-1);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar />
      
      <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-8">
        <header className="mb-8 flex items-center gap-4">
          <button onClick={handleBack} className="p-2 rounded-full hover:bg-slate-200 transition-colors">
            <ArrowLeft className="w-6 h-6 text-slate-700" />
          </button>
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Gestion des réservations</h1>
            <p className="text-slate-500 mt-2 font-medium">
              {pendingCount > 0 
                ? `Vous avez ${pendingCount} nouvelle(s) demande(s) à traiter.` 
                : "Aucune demande en attente."}
            </p>
          </div>
        </header>

        {/* Filtres dynamiques */}
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2 scrollbar-hide">
          {[
            { id: "toutes", label: `Toutes (${reservations.length})` },
            { id: "en_attente", label: `En attente (${pendingCount})` },
            { id: "accepte", label: `Acceptées (${reservations.filter(r => r.statut === "accepte").length})` },
            { id: "refuse", label: `Refusées (${reservations.filter(r => r.statut === "refuse").length})` },
            { id: "annule", label: `Annulées (${reservations.filter(r => r.statut === "annule").length})` },
          ].map((f) => (
            <Button
              key={f.id}
              variant={filter === f.id ? "default" : "outline"}
              className={`rounded-full px-6 transition-all ${filter === f.id ? "shadow-md" : "bg-white"}`}
              onClick={() => setFilter(f.id as FilterStatus)}
            >
              {f.label}
            </Button>
          ))}
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-4">
            <Loader2 className="animate-spin w-10 h-10 text-primary" />
            <p className="text-slate-500">Récupération des demandes...</p>
          </div>
        ) : filteredReservations.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200">
            <Users className="w-16 h-16 text-slate-200 mx-auto mb-4" />
            <p className="text-slate-500 font-medium">Aucune demande trouvée</p>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredReservations.map(r => (
              <div key={r.id} className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                {/* Header du Trajet */}
                <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-primary" />
                    <span className="font-bold text-slate-800">{r.depart} → {r.destination}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500">
                    <Calendar className="w-4 h-4" />
                    <span>{new Date(r.date_trajet).toLocaleDateString('fr-FR')} • {r.heure_depart}</span>
                  </div>
                </div>

                {/* Corps de la carte */}
                <div className="p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <Avatar className="w-14 h-14 ring-2 ring-slate-100">
                        {/* Affichage dynamique de l'avatar du passager */}
                        {r.passager_avatar && (
                          <AvatarImage 
                            src={getAssetUrl(`/uploads/avatars/${r.passager_avatar}`)} 
                            alt={r.passager_prenom}
                            className="object-cover"
                          />
                        )}
                        <AvatarFallback className="bg-primary text-white font-bold text-lg">
                          {r.passager_prenom?.[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">{r.passager_prenom} {r.passager_nom || ""}</h3>
                        <p className="text-primary font-bold text-sm mt-1">{r.nombre_places} place(s) réservée(s)</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge className={`${statusConfig[r.statut]?.class} border-0 mb-2`}>
                        {statusConfig[r.statut]?.label}
                      </Badge>
                      <p className="text-xl font-black text-slate-900">{(r.prix * r.nombre_places).toLocaleString()} FDJ</p>
                    </div>
                  </div>

                  {r.message_passager && (
                    <div className="mt-4 p-3 bg-blue-50/50 rounded-xl flex gap-2 items-start border border-blue-100">
                      <Info className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                      <p className="text-sm text-slate-600 italic">"{r.message_passager}"</p>
                    </div>
                  )}

                  {/* Actions de gestion */}
                  <div className="flex flex-wrap items-center gap-3 mt-6 pt-6 border-t border-slate-100">
                    {r.statut === "en_attente" ? (
                      <>
                        <Button className="flex-1 rounded-xl h-11 font-bold" onClick={() => handleAction(r.id, "accepte")}>
                          <CheckCircle className="w-4 h-4 mr-2" /> Accepter
                        </Button>
                        <Button 
                          variant="outline" 
                          className="flex-1 rounded-xl h-11 font-bold text-destructive border-destructive/20 hover:bg-destructive/5" 
                          onClick={() => setRefuseDialog(r)} // Ouvre le nouveau modal
                        >
                          <XCircle className="w-4 h-4 mr-2" /> Refuser
                        </Button>
                      </>
                    ) : r.statut === "annule" ? (
                      <div className="flex-1 text-center py-3">
                        <p className="text-sm text-muted-foreground font-medium">
                          Le passager a annulé cette demande
                        </p>
                      </div>
                    ) : (
                      <div className="flex-1 flex gap-2">
                        <Button variant="secondary" className="flex-1 rounded-xl" onClick={() => setProfileDialog(r)}>
                          <Eye className="w-4 h-4 mr-2" /> Profil
                        </Button>
                        <Button variant="outline" className="flex-1 rounded-xl" asChild>
                          <a href={`tel:${r.passager_phone}`}><Phone className="w-4 h-4 mr-2" /> Appeler</a>
                        </Button>
                      </div>
                    )}
                    <Button variant="outline" size="icon" className="rounded-xl h-11 w-11" onClick={() => window.open(`https://wa.me/${r.passager_phone?.replace(/\s+/g, '')}`)}>
                      <MessageCircle className="w-5 h-5 text-green-600" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
       
      {/* Boite de dialogue pour le profil */}
      <Dialog open={!!profileDialog} onOpenChange={() => setProfileDialog(null)}>
        <DialogContent className="sm:max-w-md rounded-3xl">
          <DialogHeader><DialogTitle className="text-xl font-bold">Détails du Passager</DialogTitle></DialogHeader>
          {profileDialog && (
            <div className="space-y-6 pt-4 text-center">
                <Avatar className="w-24 h-24 mx-auto border-4 border-slate-50">
                    {profileDialog.passager_avatar && (
                      <AvatarImage 
                        src={getAssetUrl(`/uploads/avatars/${profileDialog.passager_avatar}`)} 
                        alt={profileDialog.passager_prenom}
                        className="object-cover"
                      />
                    )}
                    <AvatarFallback className="bg-primary text-white text-3xl font-bold uppercase">{profileDialog.passager_prenom[0]}</AvatarFallback>
                </Avatar>
                <div>
                    <h2 className="text-2xl font-black text-slate-900">{profileDialog.passager_prenom}</h2>
                    <p className="text-slate-500 font-medium">{profileDialog.passager_phone}</p>
                </div>
                <div className="bg-slate-50 p-6 rounded-3xl grid grid-cols-2 gap-4 text-center">
                    <div>
                        <p className="text-xs text-slate-400 uppercase font-bold tracking-widest">Places</p>
                        <p className="text-lg font-black text-primary">{profileDialog.nombre_places}</p>
                    </div>
                    <div className="border-l border-slate-200">
                        <p className="text-xs text-slate-400 uppercase font-bold tracking-widest">Total</p>
                        <p className="text-lg font-black text-slate-900">{profileDialog.prix * profileDialog.nombre_places} FDJ</p>
                    </div>
                </div>
                <div className="flex gap-2">
                  <Button className="flex-1 rounded-2xl h-12 font-bold" onClick={() => window.open(`https://wa.me/${profileDialog.passager_phone}`)}>
                      WhatsApp
                  </Button>
                  <Button variant="outline" className="flex-1 rounded-2xl h-12 font-bold" asChild>
                      <Link to={`/driver/${profileDialog.passager_id}`}>Voir Profil</Link>
                  </Button>
                </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      {/* Boite de dialogue pour le Refus avec motif */}
<Dialog open={!!refuseDialog} onOpenChange={() => setRefuseDialog(null)}>
  <DialogContent className="sm:max-w-md rounded-3xl">
    <DialogHeader>
      <DialogTitle className="text-xl font-bold text-destructive">Refuser la réservation</DialogTitle>
    </DialogHeader>
    <div className="space-y-4 pt-4">
      <p className="text-sm text-slate-500 font-medium">
        Expliquez brièvement à <strong>{refuseDialog?.passager_prenom}</strong> pourquoi vous ne pouvez pas accepter sa demande.
      </p>
      <textarea
        className="w-full min-h-[100px] p-4 rounded-2xl border border-slate-200 bg-slate-50 focus:ring-2 focus:ring-primary focus:border-transparent outline-none transition-all text-sm"
        placeholder="Ex: Désolé, j'ai déjà plus de place / Changement de programme..."
        value={refusalMotif}
        onChange={(e) => setRefusalMotif(e.target.value)}
      />
      <div className="flex gap-2">
        <Button variant="ghost" className="flex-1 rounded-2xl" onClick={() => setRefuseDialog(null)}>
          Annuler
        </Button>
        <Button 
          variant="destructive" 
          className="flex-1 rounded-2xl font-bold"
          onClick={handleConfirmRefusal}
          disabled={isSubmittingRefusal || !refusalMotif.trim()}
        >
          {isSubmittingRefusal ? <Loader2 className="animate-spin w-4 h-4" /> : "Confirmer le refus"}
        </Button>
      </div>
    </div>
  </DialogContent>
</Dialog>
    </div>
  );
};

export default DriverReservations;