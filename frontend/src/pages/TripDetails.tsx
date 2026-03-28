import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import {
  Star, Shield, CheckCircle, Users, Cigarette,
  Dog, Music, MessageCircle, ChevronLeft, AlertTriangle,
  Car, ChevronRight, CalendarClock, Ban, Loader2
} from "lucide-react";
import Navbar from "@/components/Navbar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getTrajetById } from "@/services/apiTrajet";

const TripDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedSeats = parseInt(searchParams.get("seats") || "1", 10);

  const [trip, setTrip] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchTripData = async () => {
      try {
        setIsLoading(true);
        if (id) {
          const data = await getTrajetById(id);
          setTrip(data);
        }
      } catch (error) {
        console.error("Erreur chargement trajet:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchTripData();
  }, [id]);

  if (isLoading) return (
    <div className="min-h-screen flex flex-col bg-secondary">
      <Navbar />
      <div className="flex-1 flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-10 h-10 text-primary animate-spin" />
        <p className="font-bold text-primary animate-pulse">Chargement du trajet...</p>
      </div>
    </div>
  );

  if (!trip) return (
    <div className="min-h-screen flex flex-col bg-secondary">
      <Navbar />
      <div className="flex-1 flex items-center justify-center font-bold text-muted-foreground">
        Trajet introuvable
      </div>
    </div>
  );

  const driverFullName = `${trip.prenom} ${trip.nom}`;
  const initials = ((trip.prenom?.[0] || "") + (trip.nom?.[0] || "")).toUpperCase();
  const prefs = typeof trip.preferences === "string" ? JSON.parse(trip.preferences) : trip.preferences;

  // Calcul de la date formatée
  const dateObj = new Date(trip.date_trajet);
  const days = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
  const months = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const formattedDate = `${days[dateObj.getDay()]} ${dateObj.getDate()} ${months[dateObj.getMonth()]}`;

  return (
    <div className="min-h-screen flex flex-col bg-secondary pb-12">
      <Navbar />

      <div className="flex-1 max-w-6xl mx-auto w-full px-4 py-8">
        
        <Button 
          variant="ghost" 
          size="sm"
          onClick={() => navigate(-1)} 
          className="mb-6 group text-muted-foreground hover:text-primary transition-colors p-0 hover:bg-transparent"
        >
          <div className="flex items-center gap-2">
            <div className="bg-background border border-border rounded-full p-1 group-hover:border-primary group-hover:bg-primary/5 transition-all">
              <ChevronLeft className="w-4 h-4" />
            </div>
            <span className="font-semibold">Retour aux résultats</span>
          </div>
        </Button>

        <h1 className="text-3xl font-black text-foreground mb-8 tracking-tight">Détails du trajet</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* ── Colonne gauche ── */}
          <div className="lg:col-span-2 space-y-4">

            {/* Itinéraire */}
            <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
              <div className="flex items-start gap-4">
                <div className="flex flex-col items-end w-14 shrink-0 gap-1">
                  <p className="text-lg font-bold text-foreground">{trip.heure_depart}</p>
                  <p className="text-xs text-muted-foreground mt-10">Arrivée</p>
                </div>
                <div className="flex flex-col items-center pt-2">
                  <div className="w-4 h-4 rounded-full border-4 border-primary bg-background" />
                  <div className="w-0.5 flex-1 bg-border min-h-[60px]" />
                  <div className="w-4 h-4 rounded-full border-4 border-foreground bg-background" />
                </div>
                <div className="flex flex-col justify-between min-h-[80px] flex-1">
                  <div>
                    <p className="font-bold text-foreground text-xl">{trip.depart}</p>
                    {trip.description && <p className="text-sm text-muted-foreground mt-1 italic">"{trip.description}"</p>}
                  </div>
                  <p className="font-bold text-foreground text-xl mt-4">{trip.destination}</p>
                </div>
              </div>
            </div>

            {/* Conducteur */}
            <button 
              onClick={() => navigate(`/driver/${trip.conducteur_id}`)}
              className="w-full bg-card rounded-2xl border border-border p-6 shadow-sm flex flex-col text-left transition-all hover:border-primary/30 hover:shadow-md group"
            >
              <div className="flex items-center justify-between w-full">
                <div className="flex items-center gap-4">
                  <Avatar className="w-16 h-16 border-2 border-primary/20 group-hover:border-primary/50 transition-colors">
                    <AvatarImage src={trip.avatar} alt={driverFullName} className="object-cover" />
                    <AvatarFallback className="bg-primary/10 text-primary font-bold text-xl">{initials}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-bold text-foreground text-lg group-hover:text-primary transition-colors">{driverFullName}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Star className="w-4 h-4 fill-primary text-primary" />
                      <span className="font-semibold text-foreground">{trip.rating || "5.0"}/5</span>
                    </div>
                  </div>
                </div>
                <div className="bg-secondary p-2 rounded-full group-hover:bg-primary group-hover:text-white transition-all">
                  <ChevronRight className="w-5 h-5" />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 mt-5 pt-5 border-t border-border w-full">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100 uppercase tracking-tighter">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Profil Vérifié</span>
                </div>
                <div className="flex items-center gap-2 text-xs font-bold text-muted-foreground bg-secondary px-2.5 py-1 rounded-full border border-border uppercase tracking-tighter">
                  <Ban className="w-3.5 h-3.5" />
                  <span>Annule rarement</span>
                </div>
              </div>
            </button>

            {/* Info confirmation & Chat Interne SafarSalam */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-card rounded-2xl border border-border p-5 flex items-center gap-3 text-sm text-muted-foreground">
                <CalendarClock className="w-5 h-5 text-muted-foreground shrink-0" />
                <span>Confirmation après acceptation du conducteur</span>
              </div>
              <div className="bg-card rounded-2xl border border-border p-5 flex items-center justify-center">
                <Button
                  variant="outline"
                  onClick={() => navigate(`/chat?trajet=${trip.id}&dest=${trip.conducteur_id}`)}
                  className="inline-flex items-center gap-2 text-primary font-bold hover:bg-primary/5 px-4 py-2 rounded-xl transition-colors border border-primary/20 w-full justify-center h-auto"
                >
                  <MessageCircle className="w-5 h-5" />
                  Discuter avec {trip.prenom}
                </Button>
              </div>
            </div>

            {/* Préférences */}
            <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
              <h3 className="font-bold text-foreground mb-4">À propos de ce trajet</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-3 text-sm p-3 rounded-xl bg-secondary/50">
                  <Cigarette className={`w-5 h-5 ${prefs?.smoking ? "text-orange-500" : "text-muted-foreground/40"}`} />
                  <span className="font-medium">{prefs?.smoking ? "Cigarette autorisée" : "Non fumeur"}</span>
                </div>
                <div className="flex items-center gap-3 text-sm p-3 rounded-xl bg-secondary/50">
                  <Dog className={`w-5 h-5 ${prefs?.pets ? "text-green-500" : "text-muted-foreground/40"}`} />
                  <span className="font-medium">{prefs?.pets ? "Animaux acceptés" : "Pas d'animaux"}</span>
                </div>
                <div className="flex items-center gap-3 text-sm p-3 rounded-xl bg-secondary/50">
                  <Music className={`w-5 h-5 ${prefs?.music ? "text-blue-500" : "text-muted-foreground/40"}`} />
                  <span className="font-medium">{prefs?.music ? "Musique acceptée" : "Trajet calme"}</span>
                </div>
                <div className="flex items-center gap-3 text-sm p-3 rounded-xl bg-secondary/50">
                  <Users className="w-5 h-5 text-muted-foreground" />
                  <span className="font-medium">Max. {prefs?.maxBackSeat || 2} à l'arrière</span>
                </div>
              </div>
            </div>

            {/* Signalement */}
            <div className="pt-4 border-t border-border/50">
              <button
                onClick={() => navigate(`/report/trip/${trip.id}`)}
                className="flex items-center gap-2 text-[11px] font-bold text-muted-foreground hover:text-red-500 uppercase tracking-widest transition-all group"
              >
                <div className="p-1.5 rounded-lg bg-muted group-hover:bg-red-50 transition-colors">
                  <AlertTriangle className="w-3.5 h-3.5" />
                </div>
                Signaler une anomalie sur cette annonce
              </button>
            </div>
          </div>

          {/* ── Panneau droit sticky ── */}
          <div className="lg:col-span-1">
            <div className="bg-card rounded-2xl border border-border p-6 sticky top-24 shadow-md space-y-5">
              <h2 className="text-xl font-black text-foreground capitalize">{formattedDate}</h2>

              <div className="flex items-start gap-3 py-4 border-y border-border">
                <div className="flex flex-col items-center pt-1.5">
                  <div className="w-2.5 h-2.5 rounded-full border-2 border-primary bg-background" />
                  <div className="w-0.5 h-10 bg-border" />
                  <div className="w-2.5 h-2.5 rounded-full border-2 border-foreground bg-background" />
                </div>
                <div className="flex flex-col justify-between h-14 text-sm font-semibold">
                  <div>
                    <p className="text-xs text-muted-foreground">{trip.heure_depart}</p>
                    <p>{trip.depart}</p>
                  </div>
                  <p>{trip.destination}</p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-2">
                <span className="text-muted-foreground text-sm font-medium">
                  {requestedSeats} {requestedSeats > 1 ? "passagers" : "passager"}
                </span>
                <div className="text-2xl font-black text-foreground">
                  {(Number(trip.prix) * requestedSeats).toLocaleString()} FDJ
                </div>
              </div>

              {trip.places >= requestedSeats ? (
                <Button
                  className="w-full rounded-full h-14 text-base font-bold shadow-lg hover:scale-[1.02] active:scale-95 transition-all"
                  onClick={() => navigate(`/reservation/${trip.id}?seats=${requestedSeats}`)}
                >
                  <Car className="w-5 h-5 mr-2" /> Réserver ce trajet
                </Button>
              ) : (
                <div className="bg-red-50 border border-red-100 p-4 rounded-xl text-center text-red-600 font-bold">
                    Places insuffisantes
                </div>
              )}

              <p className="text-center text-xs text-muted-foreground font-medium">
                Il reste <span className="text-foreground font-bold">{trip.places}</span> places disponibles
              </p>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default TripDetails;