import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { Search, ArrowLeft, ChevronRight, ChevronDown, Clock, Minus, Plus, Check, X, Users, Car, Star, HelpCircle, MapPin, Dog, Cigarette, Music } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { djiboutiCities, mockTrips } from "@/data/mockData";
import Map, { Marker } from "react-map-gl";
import type { MapRef } from "react-map-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogClose } from "@/components/ui/dialog";
import { MAPBOX_TOKEN } from "@/lib/mapbox";
import { publierTrajet,obtenirSuggestionsPrix } from "@/services/apiTrajet";
import { useAuth } from "@/contexts/AuthContext";

// City coordinates [lng, lat] for Mapbox
const cityCoords: Record<string, [number, number]> = {
  "Djibouti-ville": [43.1456, 11.5884],
  "Tadjourah": [42.8833, 11.7833],
  "Obock": [43.2903, 11.9681],
  "Dikhil": [42.3697, 11.1092],
  "Ali Sabieh": [42.7128, 11.1553],
  "Arta": [42.8472, 11.5225],
  "Lac Assal": [42.4000, 11.5500],
  "Lac Abbé": [41.7500, 11.1583],
  "Îles Moucha": [43.2333, 11.5167],
  "Forêt du Day": [42.6333, 11.7667],
  "Loyada": [43.2500, 11.4500],
};

// Address suggestions per city
const addressSuggestions: Record<string, { name: string; coords: [number, number] }[]> = {
  "Djibouti-ville": [
    { name: "Gare routière de Djibouti", coords: [43.1480, 11.5920] },
    { name: "Place Mahmoud Harbi", coords: [43.1440, 11.5870] },
    { name: "Marché central", coords: [43.1470, 11.5860] },
    { name: "Aéroport international", coords: [43.1594, 11.5473] },
    { name: "Hôpital Peltier", coords: [43.1390, 11.5910] },
    { name: "Université de Djibouti", coords: [43.1350, 11.5750] },
  ],
  "Tadjourah": [
    { name: "Port de Tadjourah", coords: [42.8810, 11.7850] },
    { name: "Mosquée ancienne", coords: [42.8850, 11.7820] },
    { name: "Place centrale", coords: [42.8833, 11.7833] },
    { name: "Gare routière de Tadjourah", coords: [42.8870, 11.7800] },
  ],
  "Obock": [
    { name: "Port d'Obock", coords: [43.2880, 11.9700] },
    { name: "Centre-ville Obock", coords: [43.2903, 11.9681] },
    { name: "Plage d'Obock", coords: [43.2950, 11.9720] },
  ],
  "Dikhil": [
    { name: "Gare routière de Dikhil", coords: [42.3710, 11.1110] },
    { name: "Centre-ville Dikhil", coords: [42.3697, 11.1092] },
    { name: "Marché de Dikhil", coords: [42.3680, 11.1080] },
  ],
  "Ali Sabieh": [
    { name: "Gare routière Ali Sabieh", coords: [42.7140, 11.1570] },
    { name: "Centre-ville Ali Sabieh", coords: [42.7128, 11.1553] },
  ],
  "Arta": [
    { name: "Centre-ville Arta", coords: [42.8480, 11.5230] },
    { name: "Gare routière Arta", coords: [42.8460, 11.5210] },
    { name: "Source thermale d'Arta", coords: [42.8500, 11.5250] },
  ],
  "Lac Assal": [
    { name: "Parking Lac Assal", coords: [42.4010, 11.5510] },
    { name: "Point de vue Lac Assal", coords: [42.3990, 11.5490] },
  ],
  "Loyada": [
    { name: "Frontière de Loyada", coords: [43.2510, 11.4510] },
    { name: "Centre-ville Loyada", coords: [43.2500, 11.4500] },
  ],
};

const suggestions = [
  { name: "Djibouti-ville", sub: "Capitale" },
  { name: "Tadjourah", sub: "Région de Tadjourah" },
  { name: "Obock", sub: "Région d'Obock" },
  { name: "Dikhil", sub: "Région de Dikhil" },
  { name: "Ali Sabieh", sub: "Région d'Ali Sabieh" },
  { name: "Arta", sub: "Région d'Arta" },
  { name: "Lac Assal", sub: "Site touristique" },
  { name: "Loyada", sub: "Ville frontalière" },
];

const STEPS = ["departure", "destination", "date", "time", "passengers", "price", "confirm"] as const;
type Step = typeof STEPS[number];

const Logo = ({ onClick }: { onClick: () => void }) => (
  <button onClick={onClick} className="flex items-center gap-2 hover:opacity-80 transition-opacity">
    <svg width="40" height="28" viewBox="0 0 40 28" fill="none">
      <circle cx="12" cy="14" r="10" stroke="hsl(var(--primary))" strokeWidth="3" />
      <circle cx="28" cy="14" r="10" stroke="hsl(var(--primary))" strokeWidth="3" />
    </svg>
    <span className="text-xl font-extrabold text-foreground">SafarSalam</span>
  </button>
);

const PreciseAddressOverlay = ({ open, onClose }: { open: boolean; onClose: () => void }) => {
  if (!open) return null;
  return (
    <div className="absolute inset-0 z-[1100] flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="bg-background rounded-2xl shadow-2xl max-w-sm w-full mx-4 p-6 flex flex-col items-center">
        <div className="w-40 h-40 mb-4 flex items-center justify-center">
          <svg viewBox="0 0 200 200" className="w-full h-full">
            <ellipse cx="100" cy="140" rx="80" ry="30" fill="hsl(var(--primary) / 0.1)" />
            <path d="M100 30 C60 30 40 65 40 95 C40 135 100 175 100 175 C100 175 160 135 160 95 C160 65 140 30 100 30Z" fill="hsl(var(--primary))" />
            <circle cx="100" cy="90" r="25" fill="hsl(var(--background))" />
            <circle cx="100" cy="90" r="12" fill="hsl(var(--primary) / 0.6)" />
            <line x1="155" y1="50" x2="175" y2="35" stroke="hsl(var(--primary) / 0.4)" strokeWidth="4" strokeLinecap="round" />
            <line x1="160" y1="70" x2="180" y2="65" stroke="hsl(var(--primary) / 0.3)" strokeWidth="3" strokeLinecap="round" />
          </svg>
        </div>
        <h2 className="text-lg font-black text-foreground text-center leading-tight mb-5">
          Indiquez un lieu précis, nous recommanderons votre trajet aux passagers situés à proximité.
        </h2>
        <Button onClick={onClose} className="rounded-full px-10" size="lg">
          C'est compris !
        </Button>
      </div>
    </div>
  );
};

// Mapbox map confirmation step
const MapConfirmStep = ({
  title, cityName, onClear, onContinue,
}: {
  title: string; cityName: string; onClear: () => void; onContinue: () => void;
}) => {
  const coords = cityCoords[cityName];
  const [selectedAddress, setSelectedAddress] = useState(cityName);
  const [selectedCoords, setSelectedCoords] = useState<[number, number]>(coords || [43.1456, 11.5884]);
  const [showPreciseOverlay, setShowPreciseOverlay] = useState(false);
  const addrSuggestions = addressSuggestions[cityName] || [];
  const [showSuggestions, setShowSuggestions] = useState(true);
  const mapRef = useRef<MapRef>(null);

  const handleSelectSuggestion = (suggestion: { name: string; coords: [number, number] }) => {
    setSelectedAddress(suggestion.name);
    setSelectedCoords(suggestion.coords);
    mapRef.current?.flyTo({ center: suggestion.coords, zoom: 16, duration: 1200 });
  };

  return (
    <div className="flex-1 flex flex-col md:flex-row min-h-0 relative">
      {/* Left panel */}
      <div className="md:w-[45%] flex flex-col justify-start px-6 sm:px-12 pt-8 pb-6 relative z-10">
        <h1 className="text-2xl sm:text-3xl font-black text-foreground mb-6 italic">{title}</h1>
        <button
          onClick={() => setShowPreciseOverlay(true)}
          className="flex items-center gap-2 text-sm text-muted-foreground mb-4 hover:text-foreground transition-colors w-fit rounded-full border border-border px-4 py-2"
        >
          <HelpCircle className="w-4 h-4" />
          Pourquoi une adresse précise ?
        </button>
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-muted/50 border border-border mb-6">
          <button onClick={onClear} className="text-muted-foreground hover:text-foreground">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <span className="font-semibold text-foreground flex-1">{selectedAddress}</span>
          <button onClick={onClear} className="text-muted-foreground hover:text-foreground">
            <X className="w-5 h-5" />
          </button>
        </div>
        <Button onClick={onContinue} className="rounded-full w-full" size="lg">
          Enregistrer
        </Button>
        <PreciseAddressOverlay open={showPreciseOverlay} onClose={() => setShowPreciseOverlay(false)} />
      </div>

      {/* Right map */}
      <div className="md:w-[55%] h-64 md:h-auto min-h-[300px] md:min-h-0 flex-1 relative">
        {coords && (
          <Map
            ref={mapRef}
            mapboxAccessToken={MAPBOX_TOKEN}
            initialViewState={{
              longitude: selectedCoords[0],
              latitude: selectedCoords[1],
              zoom: 15,
            }}
            style={{ width: "100%", height: "100%" }}
            mapStyle="mapbox://styles/mapbox/satellite-streets-v12"
          >
            {/* Selected location marker */}
            <Marker longitude={selectedCoords[0]} latitude={selectedCoords[1]} anchor="bottom">
              <div className="flex flex-col items-center">
                <svg width="36" height="46" viewBox="0 0 36 46" fill="none">
                  <path d="M18 44 C18 44 34 28 34 18 C34 9.2 26.8 2 18 2 C9.2 2 2 9.2 2 18 C2 28 18 44 18 44Z" fill="#2563eb" stroke="white" strokeWidth="2"/>
                  <circle cx="18" cy="18" r="6" fill="white"/>
                </svg>
              </div>
            </Marker>

            {/* Blue suggestion markers */}
            {showSuggestions && addrSuggestions.map((s, i) => (
              (s.coords[0] !== selectedCoords[0] || s.coords[1] !== selectedCoords[1]) ? (
                <Marker key={i} longitude={s.coords[0]} latitude={s.coords[1]} anchor="center"
                  onClick={() => handleSelectSuggestion(s)}
                >
                  <div className="cursor-pointer">
                    <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
                      <circle cx="14" cy="14" r="12" fill="#2563eb" stroke="white" strokeWidth="2"/>
                      <circle cx="14" cy="14" r="4" fill="white"/>
                    </svg>
                  </div>
                </Marker>
              ) : null
            ))}
          </Map>
        )}
        {addrSuggestions.length > 0 && (
          <button
            onClick={() => setShowSuggestions(!showSuggestions)}
            className="absolute top-4 right-4 z-10 bg-background/90 backdrop-blur-sm text-primary font-semibold text-sm px-4 py-2 rounded-full shadow-lg hover:bg-background transition-colors border border-border"
          >
            {showSuggestions ? "Masquer les suggestions" : "Voir les suggestions"}
          </button>
        )}
      </div>
    </div>
  );
};

const CitySearchStep = ({
  title, search, setSearch, cities, onSelect, excludeCity,
}: {
  title: string; search: string; setSearch: (v: string) => void;
  cities: typeof suggestions; onSelect: (name: string) => void; excludeCity?: string;
}) => {
  const filtered = useMemo(() => {
    const list = excludeCity ? cities.filter(c => c.name !== excludeCity) : cities;
    if (!search.trim()) return list;
    return list.filter(s => s.name.toLowerCase().includes(search.toLowerCase()));
  }, [search, cities, excludeCity]);

  return (
    <div className="flex-1 flex items-start justify-center pt-12 px-4">
      <div className="w-full max-w-2xl">
        <h1 className="text-3xl sm:text-4xl font-black text-foreground text-center mb-8 italic">{title}</h1>
        <div className="relative mb-4">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Saisissez l'adresse précise"
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-12 h-14 rounded-2xl text-base border border-border bg-muted/30"
            autoFocus
          />
        </div>
        <div className="space-y-0">
          {filtered.map((s, i) => (
            <button
              key={s.name}
              onClick={() => onSelect(s.name)}
              className={`w-full flex items-center gap-4 px-5 py-5 transition-colors text-left border-b border-border last:border-b-0 ${
                i === 0 ? "bg-muted/50 rounded-xl" : "hover:bg-muted/30"
              }`}
            >
              <Clock className="w-5 h-5 text-muted-foreground flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="font-bold text-foreground">{s.name}</p>
                <p className="text-sm text-muted-foreground">{s.sub}</p>
              </div>
              <ChevronRight className="w-5 h-5 text-muted-foreground flex-shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

const SimilarTripCard = ({ trip }: { trip: any }) => {
  // Sécurité : si trip est null ou undefined, on ne rendu rien
  if (!trip) return null;

  // On adapte les noms des variables aux colonnes SQL (prenom, prix, etc.)
  // On prévoit des valeurs par défaut au cas où
  const driverName = trip.prenom || "Conducteur";
  const price = trip.prix || 0;
  const departureTime = trip.heure_depart || "--:--";
  const departureCity = trip.depart || "";
  const destinationCity = trip.destination || "";
  
  // Calcul des initiales pour l'avatar
  const initials = driverName.split(" ").map((n: string) => n[0]).join("").toUpperCase();

  return (
    <div className="rounded-xl border border-border bg-card p-4 mb-3 shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2 text-sm">
          {/* Heure de départ venant de la BDD */}
          <span className="font-bold text-foreground">{departureTime}</span>
          <span className="text-muted-foreground">●—————●</span>
          {/* Tu peux ajouter l'heure d'arrivée si tu l'as en BDD, sinon on laisse le trajet */}
          <span className="text-muted-foreground text-xs">Trajet direct</span>
        </div>
        <div className="text-right">
          {/* Correction du crash .toLocaleString() grâce à la valeur par défaut 'price' */}
          <span className="font-black text-lg text-emerald-600">
            {Number(price).toLocaleString()} FDJ
          </span>
          {trip.places <= 0 ? (
            <p className="text-xs text-destructive font-medium">Complet</p>
          ) : (
            <p className="text-xs text-muted-foreground">{trip.places} place(s) dispo.</p>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between text-sm mb-3">
        <span className="text-muted-foreground font-medium">{departureCity}</span>
        <span className="text-muted-foreground font-medium">{destinationCity}</span>
      </div>

      <div className="flex items-center gap-2 mt-1 pt-3 border-t border-border">
        <div className="flex items-center gap-2 flex-1">
          <Avatar className="w-8 h-8 border border-background">
            {/* Utilisation de l'avatar de la BDD s'il existe */}
            {trip.avatar ? (
              <img src={trip.avatar} alt={driverName} className="object-cover" />
            ) : (
              <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-bold">
                {initials}
              </AvatarFallback>
            )}
          </Avatar>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-foreground">{driverName}</span>
            <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
              <span>4.8 (Nouveau)</span> {/* Tu pourras lier la note réelle plus tard */}
            </div>
          </div>
        </div>
        <Car className="w-4 h-4 text-muted-foreground/50" />
      </div>
    </div>
  );
};

const PublishTrip = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [step, setStep] = useState<Step>("departure");
  const [search, setSearch] = useState("");
  const [departure, setDeparture] = useState("");
  const [destination, setDestination] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("08:00");
  const [seats, setSeats] = useState(3);
  const [maxBack, setMaxBack] = useState(false);
  const [price, setPrice] = useState(1500);
  const [description, setDescription] = useState("");
  const [allowPets, setAllowPets] = useState(false);
  const [allowSmoking, setAllowSmoking] = useState(false);
  const [allowMusic, setAllowMusic] = useState(true);
  const [published, setPublished] = useState(false);
  const [similarTrips, setSimilarTrips] = useState<any[]>([]);
  const [isLoadingPrices, setIsLoadingPrices] = useState(false);
  const [cityConfirmed, setCityConfirmed] = useState(false);

  const stepIndex = STEPS.indexOf(step);
useEffect(() => {
  const fetchSimilarPrices = async () => {
    // On ne lance l'appel que si on est sur l'étape du prix et que les villes sont saisies
    if (step === "price" && departure && destination) {
      setIsLoadingPrices(true);
      try {
        const data = await obtenirSuggestionsPrix(departure, destination);
        // Sécurité : on s'assure que data est un tableau avant de le stocker
        setSimilarTrips(Array.isArray(data) ? data : []);
      } catch (error) {
        console.error("Erreur suggestions prix:", error);
        setSimilarTrips([]); // En cas d'erreur, on vide la liste pour éviter les crashs
      } finally {
        setIsLoadingPrices(false);
      }
    }
  };

  fetchSimilarPrices();
}, [step, departure, destination]);
  const goBack = () => {
    if ((step === "departure" || step === "destination") && cityConfirmed) {
      setCityConfirmed(false);
      return;
    }
    if (stepIndex > 0) {
      const prev = STEPS[stepIndex - 1];
      setStep(prev);
      if (prev === "departure" || prev === "destination") setCityConfirmed(true);
    } else {
      navigate("/");
    }
  };

  const selectCity = (city: string, type: "departure" | "destination") => {
    setSearch("");
    if (type === "departure") setDeparture(city);
    else setDestination(city);
    setCityConfirmed(true);
  };

  const confirmCityAndNext = (type: "departure" | "destination") => {
    setCityConfirmed(false);
    if (type === "departure") setStep("destination");
    else setStep("date");
  };

const handlePublish = async () => {
    // 1. Récupérer les infos de l'utilisateur
    if (!user) {
      alert("Erreur : session expirée. Veuillez vous reconnecter.");
      navigate("/login");
      return;
    }

    // 3. Extraire l'ID (on utilise .id car c'est le nom dans ton objet)
    const conducteurId = user.id;

    // 4. Préparer les données pour le service
    const tripData = {
      conducteur_id: conducteurId, 
      depart: departure,
      destination: destination,
      date_trajet: date,
      heure_depart: time,
      prix: price,
      places: seats,
      description: description,
      preferences: {
        pets: allowPets,
        smoking: allowSmoking,
        music: allowMusic,
        maxBack: maxBack
      }
    };

    try {
      // 5. Envoyer via ton service apiTrajet
      const result = await publierTrajet(tripData);
      
      if (result.success || result.id) {
        setPublished(true);
      } else {
        alert("Erreur lors de la publication : " + (result.message || "Veuillez réessayer."));
      }
    } catch (error) {
      console.error("Erreur lors de l'appel API:", error);
      alert("Impossible de contacter le serveur.");
    }
  };

  const today = new Date();
  const currentMonth = today.getMonth();
  const currentYear = today.getFullYear();
  const months = [
    new Date(currentYear, currentMonth, 1),
    new Date(currentYear, currentMonth + 1, 1),
  ];
  const monthNames = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
  const dayNames = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

  const getDaysInMonth = (d: Date) => {
    const year = d.getFullYear();
    const month = d.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const offset = firstDay === 0 ? 6 : firstDay - 1;
    const days: (number | null)[] = Array(offset).fill(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
    return days;
  };

  const isDatePast = (day: number, monthDate: Date) => {
    const d = new Date(monthDate.getFullYear(), monthDate.getMonth(), day);
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return d < t;
  };

  const formatDateStr = (day: number, monthDate: Date) => {
    const m = String(monthDate.getMonth() + 1).padStart(2, "0");
    const dd = String(day).padStart(2, "0");
    return `${monthDate.getFullYear()}-${m}-${dd}`;
  };

  const timeOptions: string[] = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 30) {
      timeOptions.push(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
    }
  }
  const suggestedMin = 1000;
  const suggestedMax = 2500;

  if (published) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <div className="px-6 py-4">
          <Logo onClick={() => navigate("/")} />
        </div>
        <div className="flex-1 flex items-center justify-center px-4">
          <div className="bg-card rounded-2xl shadow-lg p-8 text-center max-w-md w-full border border-border">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <Check className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-xl font-black text-foreground mb-2">Trajet publié !</h2>
            <p className="text-sm text-muted-foreground mb-2">{departure} → {destination}</p>
            <p className="text-sm text-muted-foreground mb-6">{date} à {time} · {seats} places · {price.toLocaleString()} FDJ</p>
            <div className="flex gap-3 justify-center">
              <Button onClick={() => navigate("/my-trips")} className="rounded-full">Mes trajets</Button>
              <Button variant="outline" onClick={() => {
                setPublished(false); setStep("departure"); setDeparture(""); setDestination("");
                setDate(""); setTime("08:00"); setSeats(3); setPrice(1500); setCityConfirmed(false);
              }} className="rounded-full">Publier un autre</Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="px-6 py-4 flex items-center gap-4 shrink-0">
        {stepIndex > 0 || cityConfirmed ? (
          <button onClick={goBack} className="p-1 hover:bg-muted rounded-lg transition-colors">
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
        ) : null}
        <Logo onClick={() => navigate("/")} />
      </div>

      {step === "departure" && !cityConfirmed && (
        <CitySearchStep title="D'où partez-vous ?" search={search} setSearch={setSearch} cities={suggestions} onSelect={(name) => selectCity(name, "departure")} />
      )}
      {step === "departure" && cityConfirmed && (
        <MapConfirmStep title="D'où partez-vous ?" cityName={departure} onClear={() => { setCityConfirmed(false); setDeparture(""); }} onContinue={() => confirmCityAndNext("departure")} />
      )}
      {step === "destination" && !cityConfirmed && (
        <CitySearchStep title="Où allez-vous ?" search={search} setSearch={setSearch} cities={suggestions} onSelect={(name) => selectCity(name, "destination")} excludeCity={departure} />
      )}
      {step === "destination" && cityConfirmed && (
        <MapConfirmStep title="Où allez-vous ?" cityName={destination} onClear={() => { setCityConfirmed(false); setDestination(""); }} onContinue={() => confirmCityAndNext("destination")} />
      )}

      {step === "date" && (
        <div className="flex-1 flex items-start justify-center pt-8 px-4">
          <div className="w-full max-w-3xl">
            <h1 className="text-3xl sm:text-4xl font-black text-foreground text-center mb-8 italic">Quand partez-vous ?</h1>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-10">
              {months.map((monthDate, mi) => (
                <div key={mi}>
                  <div className="flex items-center justify-center gap-4 mb-4">
                    <h2 className="text-lg font-black text-foreground">{monthNames[monthDate.getMonth()]}</h2>
                    {mi === 1 && <ChevronRight className="w-5 h-5 text-foreground" />}
                  </div>
                  <div className="grid grid-cols-7 gap-0 text-center">
                    {dayNames.map(d => (
                      <div key={d} className="text-xs font-bold text-muted-foreground py-2">{d}</div>
                    ))}
                    {getDaysInMonth(monthDate).map((day, i) => (
                      <div key={i} className="aspect-square flex items-center justify-center">
                        {day && (
                          <button
                            disabled={isDatePast(day, monthDate)}
                            onClick={() => { setDate(formatDateStr(day, monthDate)); setStep("time"); }}
                            className={`w-10 h-10 rounded-full text-sm font-semibold transition-colors ${
                              date === formatDateStr(day, monthDate)
                                ? "bg-primary text-primary-foreground"
                                : isDatePast(day, monthDate)
                                ? "text-muted-foreground/30 cursor-not-allowed"
                                : day === today.getDate() && monthDate.getMonth() === today.getMonth()
                                ? "border-2 border-primary text-primary font-bold"
                                : "text-foreground hover:bg-muted"
                            }`}
                          >
                            {day}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {step === "time" && (
        <div className="flex-1 flex flex-col items-center justify-center px-4">
          <h1 className="text-2xl sm:text-3xl font-black text-foreground text-center mb-10 italic max-w-md">
            À quelle heure souhaitez-vous retrouver vos passagers ?
          </h1>
          <div className="rounded-full border border-border px-10 py-5 mb-8 flex items-center gap-3 bg-muted/20">
            <select
              value={time}
              onChange={e => setTime(e.target.value)}
              className="text-5xl sm:text-7xl font-black text-foreground bg-transparent border-none outline-none cursor-pointer text-center appearance-none"
            >
              {timeOptions.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
            <ChevronDown className="w-6 h-6 text-primary" />
          </div>
          <Button onClick={() => setStep("passengers")} className="rounded-full px-12" size="lg">Continuer</Button>
        </div>
      )}

      {step === "passengers" && (
        <div className="flex-1 flex flex-col items-center justify-start pt-12 px-4">
          <h1 className="text-2xl sm:text-3xl font-black text-foreground text-center mb-10 italic max-w-lg">
            Combien de passagers pouvez-vous accepter ?
          </h1>
          <div className="flex items-center gap-12 mb-8">
            <button onClick={() => setSeats(Math.max(1, seats - 1))} className="w-16 h-16 rounded-full border-2 border-primary flex items-center justify-center text-primary hover:bg-primary/5 transition-colors">
              <Minus className="w-7 h-7" />
            </button>
            <span className="text-7xl font-black text-foreground">{seats}</span>
            <button onClick={() => setSeats(Math.min(7, seats + 1))} className="w-16 h-16 rounded-full border-2 border-primary flex items-center justify-center text-primary hover:bg-primary/5 transition-colors">
              <Plus className="w-7 h-7" />
            </button>
          </div>
          <div className="w-full max-w-lg h-px bg-border mb-6" />
          <div className="w-full max-w-lg mb-8">
            <h3 className="font-black text-foreground mb-4 text-lg">Options passagers</h3>
            <label className="flex items-center gap-4 cursor-pointer">
              <input type="checkbox" checked={maxBack} onChange={e => setMaxBack(e.target.checked)} className="w-5 h-5 rounded border-2 border-border accent-primary" />
              <div className="flex-1">
                <p className="font-bold text-foreground">Max. 2 à l'arrière</p>
                <p className="text-sm text-muted-foreground">Le confort, c'est important ! Laissez un siège libre à l'arrière</p>
              </div>
              <Users className="w-6 h-6 text-muted-foreground" />
            </label>
          </div>
          <Button onClick={() => setStep("price")} className="rounded-full px-12" size="lg">Continuer</Button>
        </div>
      )}

      {step === "price" && (
  <div className="flex-1 flex flex-col items-center justify-start pt-12 px-4">
    <div className="flex items-center gap-10 mb-4">
      <button onClick={() => setPrice(Math.max(100, price - 100))} className="w-16 h-16 rounded-full border-2 border-primary flex items-center justify-center text-primary hover:bg-primary/5 transition-colors">
        <Minus className="w-7 h-7" />
      </button>
      <span className="text-5xl sm:text-7xl font-black text-emerald-600">{price.toLocaleString()} FDJ</span>
      <button onClick={() => setPrice(price + 100)} className="w-16 h-16 rounded-full border-2 border-primary flex items-center justify-center text-primary hover:bg-primary/5 transition-colors">
        <Plus className="w-7 h-7" />
      </button>
    </div>
    <p className="text-sm text-muted-foreground text-center mb-6">
      Ajustez votre prix en fonction des trajets réels ci-dessous.
    </p>

    <div className="w-full max-w-xl h-px bg-border mb-6" />

    {/* --- SECTION DYNAMIQUE DES TRAJETS SIMILAIRES --- */}
    <div className="w-full max-w-xl mb-8">
      <h3 className="font-black text-foreground text-lg mb-4 italic">Trajets réels sur ce parcours</h3>
      
      {isLoadingPrices ? (
        <div className="flex flex-col items-center py-10 gap-3">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-primary"></div>
          <p className="text-sm text-muted-foreground animate-pulse">Analyse des prix en cours...</p>
        </div>
      ) : similarTrips.length > 0 ? (
        <div className="space-y-3">
          {similarTrips.map((trip) => (
            <SimilarTripCard key={trip.id} trip={{
              ...trip,
              departureTime: trip.heure_depart,
              arrivalTime: "--:--", 
              duration: "Direct",
              availableSeats: trip.places,
              driver: { 
                name: trip.prenom || "Conducteur", 
                rating: "4.8", 
                avatar: trip.avatar 
              }
            }} />
          ))}
        </div>
      ) : (
        <div className="text-center py-10 border-2 border-dashed border-border rounded-3xl bg-muted/5">
          <p className="text-sm text-muted-foreground px-6">
            Aucun trajet récent trouvé entre <span className="font-bold text-foreground">{departure}</span> et <span className="font-bold text-foreground">{destination}</span>. <br/>
            <span className="mt-2 block text-primary font-medium italic">Vous allez définir le prix de référence ! 🚀</span>
          </p>
        </div>
      )}
    </div>

    {/* --- BLOC DESCRIPTION & PRÉFÉRENCES (Reste identique) --- */}
    <div className="w-full max-w-xl space-y-6 mb-10">
      <div className="space-y-2 text-left w-full">
        <h3 className="font-black text-foreground text-lg italic">Description du trajet</h3>
        <textarea 
          placeholder="Précisez le lieu de RDV, la taille des bagages..." 
          className="w-full p-4 rounded-2xl border border-border bg-muted/20 text-sm outline-none focus:ring-2 focus:ring-primary/20"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      <div className="space-y-3 text-left w-full">
        <h3 className="font-black text-foreground text-lg italic">Vos préférences</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button 
            type="button"
            onClick={() => setAllowPets(!allowPets)}
            className={`flex flex-col items-center justify-center gap-1 p-3 rounded-xl border-2 transition-all ${allowPets ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"}`}
          >
            <div className="flex items-center gap-2">
              <Dog size={18} /> <span className="text-xs font-bold">Animaux</span>
            </div>
            <span className="text-[10px] uppercase font-black">{allowPets ? "Autorisés" : "Non autorisés"}</span>
          </button>

          <button 
            type="button"
            onClick={() => setAllowSmoking(!allowSmoking)}
            className={`flex flex-col items-center justify-center gap-1 p-3 rounded-xl border-2 transition-all ${allowSmoking ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"}`}
          >
            <div className="flex items-center gap-2">
              <Cigarette size={18} /> <span className="text-xs font-bold">Fumeur</span>
            </div>
            <span className="text-[10px] uppercase font-black">{allowSmoking ? "Autorisé" : "Non autorisé"}</span>
          </button>

          <button 
            type="button"
            onClick={() => setAllowMusic(!allowMusic)}
            className={`flex flex-col items-center justify-center gap-1 p-3 rounded-xl border-2 transition-all ${allowMusic ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"}`}
          >
            <div className="flex items-center gap-2">
              <Music size={18} /> <span className="text-xs font-bold">Musique</span>
            </div>
            <span className="text-[10px] uppercase font-black">{allowMusic ? "Autorisée" : "Non autorisée"}</span>
          </button>
        </div>
      </div>
    </div>
    
    <Button onClick={() => setStep("confirm")} className="rounded-full px-12 mb-8" size="lg">Continuer</Button>
  </div>
)}

      {step === "confirm" && (
        <div className="flex-1 flex items-start justify-center pt-8 px-4">
          <div className="w-full max-w-md">
            <h1 className="text-3xl font-black text-foreground text-center mb-8 italic">Récapitulatif</h1>
            <div className="bg-card rounded-2xl border border-border p-6 space-y-4 mb-8">
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Départ</span>
                <span className="font-bold text-foreground">{departure}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Destination</span>
                <span className="font-bold text-foreground">{destination}</span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Date</span>
                <span className="font-bold text-foreground">{date}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Heure</span>
                <span className="font-bold text-foreground">{time}</span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Places</span>
                <span className="font-bold text-foreground">{seats}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Max 2 arrière</span>
                <span className="font-bold text-foreground">{maxBack ? "Oui" : "Non"}</span>
              </div>
             {/* --- RÉCAPITULATIF PRÉFÉRENCES & DESCRIPTION --- */}
              <div className="h-px bg-border" />
              <div className="flex flex-col gap-3">
                <span className="text-muted-foreground italic text-xs font-bold uppercase">Préférences & Infos</span>
                
                {/* Affichage des icônes avec texte d'état */}
                <div className="grid grid-cols-1 gap-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Dog size={16} className={allowPets ? "text-primary" : "text-muted-foreground"} />
                    <span className={allowPets ? "font-bold text-foreground" : "text-muted-foreground"}>
                      Animaux {allowPets ? "autorisés" : "non autorisés"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Cigarette size={16} className={allowSmoking ? "text-primary" : "text-muted-foreground"} />
                    <span className={allowSmoking ? "font-bold text-foreground" : "text-muted-foreground"}>
                      Fumeur {allowSmoking ? "autorisé" : "non autorisé"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Music size={16} className={allowMusic ? "text-primary" : "text-muted-foreground"} />
                    <span className={allowMusic ? "font-bold text-foreground" : "text-muted-foreground"}>
                      Musique {allowMusic ? "autorisée" : "non autorisée"}
                    </span>
                  </div>
                </div>

                {/* Affichage de la description si elle existe */}
                {description && (
                  <div className="mt-2">
                    <span className="text-[10px] text-muted-foreground font-bold uppercase">Note du conducteur :</span>
                    <p className="text-sm text-foreground bg-muted/30 p-3 rounded-xl border border-dashed border-border mt-1 italic">
                      "{description}"
                    </p>
                  </div>
                )}
              </div>
              <div className="h-px bg-border" />
              <div className="flex justify-between items-center">
                <span className="text-muted-foreground">Prix</span>
                <span className="font-black text-xl text-emerald-600">{price.toLocaleString()} FDJ</span>
              </div>
            </div>
            <Button onClick={handlePublish} className="rounded-full w-full mb-8" size="lg">Publier le trajet</Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default PublishTrip;