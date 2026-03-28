// src/components/SearchBar.tsx
import { useState, useRef } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { MapPin, ArrowLeftRight, Users, ArrowRightLeft } from "lucide-react";
import { djiboutiCities } from "@/data/mockData";
import DatePicker from "@/components/ui/DatePicker";

const SearchBar = () => {
  const navigate       = useNavigate();
  const [searchParams] = useSearchParams();

  // ── Refs pour focus automatique ───────────────────────────────────────────
  const departureRef   = useRef<HTMLInputElement>(null);
  const destinationRef = useRef<HTMLInputElement>(null);
  const dateRef        = useRef<HTMLButtonElement>(null);

  // ── State ─────────────────────────────────────────────────────────────────
  const [departure, setDeparture]     = useState(searchParams.get("from") || "");
  const [destination, setDestination] = useState(searchParams.get("to") || "");
  const [passengers, setPassengers]   = useState(parseInt(searchParams.get("seats") || "1"));
  const [travelDate, setTravelDate]   = useState(
    searchParams.get("date") || new Date().toISOString().split("T")[0]
  );

  // ── Interchanger départ ↔ destination ─────────────────────────────────────
  const swapCities = () => {
    setDeparture(destination);
    setDestination(departure);
  };

  // ── Navigation avec Entrée : départ → destination → recherche ────────────
  const handleDepartureKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      destinationRef.current?.focus();
    }
  };

  const handleDestinationKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      // Si destination remplie → lancer la recherche directement
      if (destination.trim()) {
        handleSearch();
      }
    }
  };

  // ── Validation et recherche ───────────────────────────────────────────────
  const handleSearch = () => {
    if (!departure.trim()) {
      departureRef.current?.focus();
      return;
    }
    if (!destination.trim()) {
      destinationRef.current?.focus();
      return;
    }
    const params = new URLSearchParams({
      from:  departure,
      to:    destination,
      date:  travelDate,
      seats: passengers.toString(),
    });
    navigate(`/search?${params.toString()}`);
  };

  return (
    <div className="bg-background py-6 px-4">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-col md:flex-row items-stretch bg-background border-2 border-primary rounded-2xl overflow-visible shadow-lg">

          {/* DÉPART */}
          <div className="flex-1 flex items-center gap-3 px-4 py-3 border-b md:border-b-0 md:border-r border-border">
            <MapPin className="w-5 h-5 text-muted-foreground shrink-0" />
            <input
              ref={departureRef}
              type="text"
              placeholder="Départ"
              value={departure}
              onChange={e => setDeparture(e.target.value)}
              onKeyDown={handleDepartureKeyDown}
              className="w-full bg-transparent outline-none text-foreground placeholder:text-muted-foreground"
              list="cities-from"
            />
            <datalist id="cities-from">
              {djiboutiCities.map(c => <option key={c} value={c} />)}
            </datalist>
          </div>

          {/* ✅ BOUTON INTERCHANGER départ ↔ destination */}
          <div className="hidden md:flex items-center justify-center shrink-0 -mx-4 z-10">
            <button
              type="button"
              onClick={swapCities}
              title="Interchanger départ et destination"
              className="w-8 h-8 rounded-full bg-background border-2 border-primary text-primary flex items-center justify-center hover:bg-primary hover:text-white transition-all shadow-sm"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* DESTINATION */}
          <div className="flex-1 flex items-center gap-3 px-4 py-3 border-b md:border-b-0 md:border-r border-border">
            <MapPin className="w-5 h-5 text-muted-foreground shrink-0" />
            <input
              ref={destinationRef}
              type="text"
              placeholder="Destination"
              value={destination}
              onChange={e => setDestination(e.target.value)}
              onKeyDown={handleDestinationKeyDown}
              className="w-full bg-transparent outline-none text-foreground placeholder:text-muted-foreground"
              list="cities-to"
            />
            <datalist id="cities-to">
              {djiboutiCities.map(c => <option key={c} value={c} />)}
            </datalist>
          </div>

          {/* DATE — calendrier custom */}
          <div className="relative flex items-center px-4 py-3 border-b md:border-b-0 md:border-r border-border min-w-[190px]">
            <DatePicker
              value={travelDate}
              onChange={setTravelDate}
              placeholder="Date de départ"
            />
          </div>

          {/* RETOUR (désactivé) */}
          <div className="flex items-center gap-3 px-4 py-3 border-b md:border-b-0 md:border-r border-border opacity-50 cursor-not-allowed bg-secondary/20">
            <ArrowLeftRight className="w-5 h-5 text-muted-foreground shrink-0" />
            <span className="text-muted-foreground text-sm whitespace-nowrap">Retour</span>
          </div>

          {/* PASSAGERS */}
          <div className="flex items-center gap-3 px-4 py-3 border-b md:border-b-0 md:border-r border-border">
            <Users className="w-5 h-5 text-muted-foreground shrink-0" />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPassengers(Math.max(1, passengers - 1))}
                className="w-6 h-6 rounded-full border border-primary text-primary flex items-center justify-center hover:bg-primary hover:text-white transition-all font-bold"
              >
                -
              </button>
              <span className="text-foreground font-bold min-w-[20px] text-center">
                {passengers}
              </span>
              <button
                type="button"
                onClick={() => setPassengers(Math.min(8, passengers + 1))}
                className="w-6 h-6 rounded-full border border-primary text-primary flex items-center justify-center hover:bg-primary hover:text-white transition-all font-bold"
              >
                +
              </button>
            </div>
          </div>

          {/* RECHERCHER */}
          <button
            onClick={handleSearch}
            className="bg-primary text-primary-foreground font-bold px-8 py-4 text-sm hover:opacity-90 transition-opacity whitespace-nowrap rounded-b-2xl md:rounded-b-none md:rounded-r-2xl"
          >
            Rechercher
          </button>
        </div>
      </div>
    </div>
  );
};

export default SearchBar;