import { useState, useEffect, useMemo } from "react";
import { Link, useSearchParams, useNavigate, useLocation } from "react-router-dom";
import {
  Star, Clock, Users, Cigarette, Dog, Music, Zap,
  CheckCircle, MapPin, SlidersHorizontal, X, Search
} from "lucide-react";
import Navbar from "@/components/Navbar";
import SearchBar from "@/components/SearchBar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { rechercherTrajets } from "@/services/apiTrajet";

// ─── TYPES ────────────────────────────────────────────────────────────────────
type TripDB = {
  id: string;
  prenom?: string;
  nom?: string;
  avatar?: string;
  heure_depart: string;
  heure_arrivee?: string;
  depart: string;
  destination: string;
  places: number;
  prix: number | string;
  rating?: string;
  preferences: string | {
    smoking: boolean;
    pets: boolean;
    maxBack: boolean;
    music?: boolean;
  };
};

const filterConfig = {
  sort: [
    { key: "earliest", label: "Départ le plus tôt", icon: Clock },
    { key: "cheapest", label: "Prix le plus bas",   icon: Zap   },
  ],
  services: [
    { key: "maxBack2",    label: "Max. 2 à l'arrière", icon: Users    },
    { key: "noSmoking",   label: "Non fumeur",          icon: Cigarette},
    { key: "petsAllowed", label: "Animaux autorisés",   icon: Dog      },
    { key: "music",       label: "Musique autorisée",   icon: Music    },
  ],
};

// ─── BADGE DISPONIBILITÉ ──────────────────────────────────────────────────────
const PlacesBadge = ({ places }: { places: number }) => {
  if (places === 1) return (
    <span className="text-[11px] font-bold text-orange-600 bg-orange-50 px-2 py-1 rounded-md border border-orange-100 uppercase">
      1 place restante
    </span>
  );
  return null;
};

// ─── CARTE TRAJET — DESKTOP ───────────────────────────────────────────────────
const TripCardDesktop = ({ trip, requestedSeats }: { trip: TripDB; requestedSeats: string }) => {
  const driverName = trip.prenom ? `${trip.prenom} ${trip.nom}` : "Conducteur";
  const initials   = driverName.split(" ").map(n => n[0]).join("").toUpperCase();
  const prefs      = typeof trip.preferences === "string" ? JSON.parse(trip.preferences) : trip.preferences;
  const isFull     = Number(trip.places) <= 0;
  return (
    <Link
      to={`/trip/${trip.id}?seats=${requestedSeats}`}
      className={`block bg-card rounded-xl border p-5 hover:shadow-md transition-shadow ${isFull ? "opacity-60 border-border" : "border-border"}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex-1">
          <div className="flex items-start gap-3">
            <div className="flex flex-col items-end w-16 shrink-0">
              <p className="font-bold text-lg text-foreground">{trip.heure_depart}</p>
              <p className="text-xs text-muted-foreground mt-3">--</p>
              <p className="font-bold text-lg text-foreground mt-3">{trip.heure_arrivee || ""}</p>
            </div>
            <div className="flex flex-col items-center pt-1.5">
              <div className="w-3 h-3 rounded-full border-2 border-foreground bg-background" />
              <div className="w-0.5 flex-1 bg-muted-foreground/40 min-h-[50px]" />
              <div className="w-3 h-3 rounded-full border-2 border-foreground bg-background" />
            </div>
            <div className="flex flex-col justify-between min-h-[70px]">
              <p className={`font-semibold ${isFull ? "text-muted-foreground" : "text-foreground"}`}>
                {trip.depart}
              </p>
              <p className={`font-semibold ${isFull ? "text-muted-foreground" : "text-foreground"}`}>
                {trip.destination}
              </p>
            </div>
          </div>
        </div>
        <div className="ml-6 text-right flex flex-col items-end justify-center min-w-[120px]">
          {isFull ? (
            <PlacesBadge places={0} />
          ) : (
            <>
              <div className="flex items-baseline gap-1">
                <span className="font-black text-3xl text-foreground tracking-tighter">
                  {Number(trip.prix).toLocaleString()}
                </span>
                <span className="text-lg font-black text-foreground">FDJ</span>
              </div>
              <div className="mt-1">
                <PlacesBadge places={Number(trip.places)} />
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3 mt-4 pt-3 border-t border-border">
        <Avatar className="w-10 h-10 border border-border">
          {trip.avatar && <AvatarImage src={trip.avatar} alt={driverName} className="object-cover" />}
          <AvatarFallback className="text-xs bg-primary/10 text-primary font-bold">{initials}</AvatarFallback>
        </Avatar>
        <div className="flex flex-col">
          <span className="font-medium text-foreground leading-none">{driverName}</span>
          <div className="flex items-center gap-1 text-sm mt-1">
            <Star className="w-3 h-3 fill-primary text-primary" />
            <span className="font-medium text-foreground">{trip.rating || "5.0"}</span>
          </div>
        </div>
        <div className="flex items-center gap-2 ml-auto">
          {prefs?.smoking === false && <Cigarette className="w-4 h-4 text-muted-foreground opacity-40" />}
          {prefs?.pets === true      && <Dog       className="w-4 h-4 text-muted-foreground" />}
          {prefs?.maxBack === true   && <Users     className="w-4 h-4 text-muted-foreground" />}
        </div>
      </div>
    </Link>
  );
};

// ─── CARTE TRAJET — MOBILE ────────────────────────────────────────────────────
const TripCardMobile = ({ trip, requestedSeats }: { trip: TripDB; requestedSeats: string }) => {
  const driverName = trip.prenom ? `${trip.prenom} ${trip.nom}` : "Conducteur";
  const initials   = driverName.split(" ").map(n => n[0]).join("").toUpperCase();
  const isFull     = Number(trip.places) <= 0;

  return (
    <Link
      to={`/trip/${trip.id}?seats=${requestedSeats}`}
      className={`block bg-card rounded-2xl border border-border p-4 ${isFull ? "opacity-60" : ""}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 flex-1">
          <div className="flex flex-col items-end shrink-0 w-12">
            <span className="text-sm font-bold text-foreground">{trip.heure_depart}</span>
            <span className="text-xs text-muted-foreground mt-4">--</span>
            <span className="text-sm font-bold text-foreground mt-1">{trip.heure_arrivee || ""}</span>
          </div>
          <div className="flex flex-col items-center pt-1.5 shrink-0">
            <div className="w-2 h-2 rounded-full border-2 border-foreground bg-background" />
            <div className="w-0.5 h-8 bg-muted-foreground/30" />
            <div className="w-2 h-2 rounded-full border-2 border-foreground bg-background" />
          </div>
            <div className="flex flex-col justify-between min-h-[50px]">
              <p className={`text-sm font-semibold ${isFull ? "text-muted-foreground" : "text-foreground"}`}>
                {trip.depart}
              </p>
              <p className={`text-sm font-semibold ${isFull ? "text-muted-foreground" : "text-foreground"}`}>
                {trip.destination}
              </p>
            </div>
        </div>
        <div className="text-right shrink-0">
            {isFull ? (
              <span className="text-xl font-black text-foreground italic uppercase tracking-tighter">
                Complet
              </span>
            ) : (
              <div className="flex items-baseline justify-end gap-0.5">
                <span className="text-xl font-black text-foreground">
                  {Number(trip.prix).toLocaleString()}
                </span>
                <span className="text-[10px] font-black text-foreground">FDJ</span>
              </div>
            )}
          </div>
      </div>

      <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
        <Avatar className="w-8 h-8">
          {trip.avatar && <AvatarImage src={trip.avatar} className="object-cover" />}
          <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">{initials}</AvatarFallback>
        </Avatar>
        <div>
          <span className="text-sm font-medium text-foreground">{driverName}</span>
          <div className="flex items-center gap-1">
            <Star className="w-3 h-3 fill-primary text-primary" />
            <span className="text-xs font-medium">{trip.rating || "5.0"}</span>
          </div>
        </div>
        <div className="ml-auto">
          {/* On n'affiche le badge que s'il reste exactement 1 place et que ce n'est PAS complet */}
          {!isFull && Number(trip.places) === 1 && <PlacesBadge places={1} />}
        </div>
      </div>
    </Link>
  );
};

// ─── MODAL FILTRES MOBILE ─────────────────────────────────────────────────────
const FilterModal = ({
  open, onClose, sortBy, setSortBy, activeFilters, toggleFilter, onApply
}: {
  open: boolean; onClose: () => void;
  sortBy: string; setSortBy: (v: string) => void;
  activeFilters: string[]; toggleFilter: (k: string) => void;
  onApply: () => void;
}) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col">
      <div className="flex items-center justify-between px-4 py-4 border-b border-border">
        <button onClick={onClose}><X className="w-6 h-6" /></button>
        <h2 className="text-xl font-black">Filtrer</h2>
        <button
          onClick={() => { setSortBy("earliest"); activeFilters.forEach(f => toggleFilter(f)); }}
          className="text-sm text-primary font-semibold"
        >
          Tout effacer
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-8">
        <div>
          <h3 className="text-lg font-bold mb-4">Trier par</h3>
          <div className="space-y-4">
            {filterConfig.sort.map(s => (
              <label key={s.key} className="flex items-center gap-4 cursor-pointer">
                <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${sortBy === s.key ? "border-primary" : "border-muted-foreground/50"}`}>
                  {sortBy === s.key && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
                </div>
                <span className={`flex-1 font-medium ${sortBy === s.key ? "font-bold" : ""}`}>{s.label}</span>
                <s.icon className="w-5 h-5 text-muted-foreground" />
                <input type="radio" className="sr-only" checked={sortBy === s.key} onChange={() => setSortBy(s.key)} />
              </label>
            ))}
          </div>
        </div>
        <div className="h-px bg-border" />
        <div>
          <h3 className="text-lg font-bold mb-4">Services</h3>
          <div className="space-y-4">
            {filterConfig.services.map(f => (
              <label key={f.key} className="flex items-center gap-4 cursor-pointer">
                <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${activeFilters.includes(f.key) ? "border-primary bg-primary" : "border-muted-foreground/50"}`}>
                  {activeFilters.includes(f.key) && <CheckCircle className="w-3 h-3 text-primary-foreground" />}
                </div>
                <span className="flex-1 font-medium">{f.label}</span>
                <f.icon className="w-5 h-5 text-muted-foreground" />
                <input type="checkbox" className="sr-only" checked={activeFilters.includes(f.key)} onChange={() => toggleFilter(f.key)} />
              </label>
            ))}
          </div>
        </div>
      </div>
      <div className="px-4 py-4 border-t border-border">
        <Button className="w-full h-14 rounded-full text-base font-bold" onClick={onApply}>
          Voir les trajets
        </Button>
      </div>
    </div>
  );
};

// ─── MODAL RECHERCHE MOBILE ───────────────────────────────────────────────────
// ✅ Se ferme automatiquement quand l'URL change (après clic Rechercher)
const SearchModal = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  const location = useLocation();

  useEffect(() => {
    if (open) onClose();
  }, [location.search]); // ← se déclenche dès que les params URL changent

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col">
      <div className="flex items-center gap-3 px-4 py-4 border-b border-border">
        <button onClick={onClose}><X className="w-6 h-6" /></button>
        <h2 className="text-xl font-black">Modifiez votre recherche</h2>
      </div>
      <div className="flex-1 px-4 py-4">
        <SearchBar />
      </div>
    </div>
  );
};

// ─── COMPOSANT PRINCIPAL ──────────────────────────────────────────────────────
const SearchResults = () => {
  const [searchParams]   = useSearchParams();
  const navigate         = useNavigate();
  const seats            = searchParams.get("seats") || "1";
const [visibleCount, setVisibleCount] = useState(10);
  const [trips, setTrips]                     = useState<TripDB[]>([]);
  const [isLoading, setIsLoading]             = useState(true);
  const [sortBy, setSortBy]                   = useState("earliest");
  const [activeFilters, setActiveFilters]     = useState<string[]>([]);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [showSearchModal, setShowSearchModal] = useState(false);

  const departure   = searchParams.get("from") || "";
  const destination = searchParams.get("to")   || "";
  const date        = searchParams.get("date") || "";

  useEffect(() => {
    const loadData = async () => {
      if (!departure || !destination) { setIsLoading(false); return; }
      setIsLoading(true);
      try {
        const data = await rechercherTrajets(departure, destination, date, seats);
        setTrips(data || []);
      } catch (err) {
        console.error("Erreur chargement trajets", err);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [departure, destination, date, seats]);

  const toggleFilter = (key: string) => {
    setActiveFilters(prev =>
      prev.includes(key) ? prev.filter(f => f !== key) : [...prev, key]
    );
  };

  const filteredTrips = useMemo(() => {
    return trips
      .filter(t => {
        const p = typeof t.preferences === "string" ? JSON.parse(t.preferences) : t.preferences;
        if (activeFilters.includes("noSmoking")   && p?.smoking !== false) return false;
        if (activeFilters.includes("petsAllowed") && p?.pets !== true)    return false;
        if (activeFilters.includes("maxBack2")    && p?.maxBack !== true) return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "cheapest") return Number(a.prix) - Number(b.prix);
        return a.heure_depart.localeCompare(b.heure_depart);
      });
  }, [trips, activeFilters, sortBy]);

  const activeFilterCount = activeFilters.length + (sortBy !== "earliest" ? 1 : 0);

  return (
    <div className="min-h-screen flex flex-col bg-secondary">

      {/* Desktop : Navbar + SearchBar */}
      <div className="hidden md:block">
        <Navbar />
        <SearchBar />
      </div>

      {/* Mobile : barre compacte */}
      <div className="md:hidden sticky top-0 z-40 bg-background border-b border-border shadow-sm">
        <div className="flex items-center gap-3 px-4 py-3">
          <button
            onClick={() => setShowSearchModal(true)}
            className="flex-1 flex items-center gap-3 bg-secondary rounded-2xl px-4 py-3 border border-border text-left"
          >
            <Search className="w-4 h-4 text-muted-foreground shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground truncate">
                {departure || "Départ"} → {destination || "Destination"}
              </p>
              <p className="text-xs text-muted-foreground">
                {date || "Aujourd'hui"} · {seats} passager{Number(seats) > 1 ? "s" : ""}
              </p>
            </div>
          </button>
          <button
            onClick={() => setShowFilterModal(true)}
            className="relative flex items-center gap-1.5 px-3 py-3 rounded-2xl border border-border bg-background font-semibold text-sm"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filtrer</span>
            {activeFilterCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Modals */}
      <FilterModal
        open={showFilterModal} onClose={() => setShowFilterModal(false)}
        sortBy={sortBy} setSortBy={setSortBy}
        activeFilters={activeFilters} toggleFilter={toggleFilter}
        onApply={() => setShowFilterModal(false)}
      />
      <SearchModal open={showSearchModal} onClose={() => setShowSearchModal(false)} />

      {/* Contenu */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 py-4 md:py-6">
        <div className="flex flex-col lg:flex-row gap-6">

          {/* Sidebar desktop */}
          <aside className="hidden lg:block lg:w-72 shrink-0">
  {/* Cette div interne devient le conteneur "collant" */}
  <div className="sticky top-6 space-y-6"> 
    
    {/* Carte interactive */}
    <div
      onClick={() => navigate(`/search/map?from=${departure}&to=${destination}`)}
      className="relative rounded-xl overflow-hidden cursor-pointer border border-border h-48 bg-primary/5 shadow-sm hover:shadow-md transition-all"
    >
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-b from-primary/5 to-primary/20">
        <MapPin className="w-8 h-8 text-primary mb-2" />
        <button className="bg-primary text-primary-foreground px-4 py-2 rounded-full text-sm font-bold shadow-lg hover:bg-primary/90 transition-colors">
          Voir sur la carte
        </button>
      </div>
    </div>

    {/* Section de Tri */}
    <div className="bg-card p-4 rounded-xl border border-border shadow-sm">
      <h3 className="font-bold text-foreground mb-4">Trier par</h3>
      <div className="space-y-3">
        {filterConfig.sort.map(s => (
          <label key={s.key} className="flex items-center gap-3 cursor-pointer group">
            <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${sortBy === s.key ? "border-primary bg-primary/10" : "border-muted-foreground/50"}`}>
              {sortBy === s.key && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
            </div>
            <span className={`text-sm flex-1 ${sortBy === s.key ? "font-bold text-primary" : "text-foreground"}`}>{s.label}</span>
            <s.icon className={`w-4 h-4 ${sortBy === s.key ? "text-primary" : "text-muted-foreground"}`} />
            <input type="radio" className="sr-only" checked={sortBy === s.key} onChange={() => setSortBy(s.key)} />
          </label>
        ))}
      </div>
    </div>

    {/* Séparateur visuel */}
    <div className="h-px bg-border mx-2" />

    {/* Section Services / Filtres */}
    <div className="bg-card p-4 rounded-xl border border-border shadow-sm">
      <h3 className="font-bold text-foreground mb-4">Services</h3>
      <div className="space-y-3">
        {filterConfig.services.map(f => (
          <label key={f.key} className="flex items-center gap-3 cursor-pointer group">
            <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${activeFilters.includes(f.key) ? "border-primary bg-primary" : "border-muted-foreground/50"}`}>
              {activeFilters.includes(f.key) && <CheckCircle className="w-3 h-3 text-primary-foreground" />}
            </div>
            <span className="text-sm flex-1">{f.label}</span>
            <f.icon className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
            <input type="checkbox" className="sr-only" checked={activeFilters.includes(f.key)} onChange={() => toggleFilter(f.key)} />
          </label>
        ))}
      </div>
    </div>
  </div>
</aside>

          {/* Résultats */}
          <main className="flex-1">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="hidden md:block text-lg font-medium text-muted-foreground">
                  <span className="font-bold text-foreground italic">{date || "Aujourd'hui"} :</span>{" "}
                  {departure} → {destination}
                </h1>
                {departure && destination && (
                  <p className="md:hidden text-base font-bold text-foreground">
                    {departure} → {destination}
                  </p>
                )}
              </div>
              <span className="text-sm font-semibold text-muted-foreground">
                {filteredTrips.length} trajet{filteredTrips.length !== 1 ? "s" : ""} disponible{filteredTrips.length !== 1 ? "s" : ""}
              </span>
            </div>

            <div className="space-y-3">
              {isLoading ? (
                [1, 2, 3].map(i => (
                  <div key={i} className="h-32 w-full bg-card animate-pulse rounded-xl border border-border" />
                ))
              ) : !departure || !destination ? (
                <div className="text-center py-20 bg-card rounded-xl border-2 border-dashed border-border">
                  <p className="text-muted-foreground font-medium">Entrez un départ et une destination pour rechercher des trajets.</p>
                </div>
              ) : filteredTrips.length > 0 ? (
                <>
                  {filteredTrips.slice(0, visibleCount).map(trip => (
                    <div key={trip.id} className="w-full">
                      {/* On utilise un rendu conditionnel ou on laisse CSS gérer, 
                          mais assurez-vous que les div n'ajoutent pas de marges inutiles */}
                      <div className="md:block hidden">
                        <TripCardDesktop trip={trip} requestedSeats={seats} />
                      </div>
                      <div className="block md:hidden">
                        <TripCardMobile trip={trip} requestedSeats={seats} />
                      </div>
                    </div>
                  ))}
                   {/* Bouton Voir plus */}
                  {filteredTrips.length > visibleCount && (
                    <div className="flex justify-center py-6">
                      <Button 
                        variant="outline" 
                        onClick={() => setVisibleCount(prev => prev + 5)}
                        className="rounded-full px-8 font-bold border-primary text-primary hover:bg-primary/5"
                      >
                        Afficher plus de trajets ({filteredTrips.length - visibleCount} restants)
                      </Button>
                    </div>
                  )}
                  {/* Bouton carte sticky mobile */}
                  <div className="md:hidden sticky bottom-4 mt-4">
                    <Button
                      onClick={() => navigate(`/search/map?from=${departure}&to=${destination}`)}
                      className="w-full h-12 rounded-full font-bold shadow-lg"
                    >
                      <MapPin className="w-4 h-4 mr-2" /> Afficher les trajets sur la carte
                    </Button>
                  </div>
                </>
              ) : (
                <div className="text-center py-20 bg-card rounded-xl border-2 border-dashed border-border">
                  <p className="text-muted-foreground">Aucun trajet ne correspond à vos critères.</p>
                </div>
              )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
};

export default SearchResults;