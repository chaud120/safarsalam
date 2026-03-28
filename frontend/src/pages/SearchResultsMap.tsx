import React, { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import { Star, X, Zap, Users } from "lucide-react";
import Map, { Marker, Source, Layer, Popup } from "react-map-gl";
import type { MapRef } from "react-map-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { mockTrips, type Trip } from "@/data/mockData";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { MAPBOX_TOKEN } from "@/lib/mapbox";

// [lng, lat] for Mapbox
const cityCoords: Record<string, [number, number]> = {
  "Djibouti-ville": [43.1456, 11.5880],
  "Tadjourah": [42.8833, 11.7833],
  "Obock": [43.2903, 11.9683],
  "Dikhil": [42.3700, 11.1092],
  "Ali Sabieh": [42.7125, 11.1559],
  "Arta": [42.8472, 11.5236],
  "Lac Assal": [42.4000, 11.5500],
  "Lac Abbé": [42.0833, 11.1667],
  "Loyada": [43.2500, 11.4500],
};

const CompactTripCard = ({ trip, isSelected, onClick }: { trip: Trip; isSelected: boolean; onClick: () => void }) => {
  const initials = trip.driver.name.split(" ").map(n => n[0]).join("");
  return (
    <div
      onClick={onClick}
      className={`rounded-xl border p-4 cursor-pointer transition-all ${isSelected ? "border-primary shadow-md bg-primary/5" : "border-border bg-card hover:shadow-sm"}`}
    >
      <div className="flex items-start justify-between">
        <div className="flex gap-3">
          <div className="flex flex-col items-end w-12 shrink-0 text-sm">
            <p className="font-bold text-foreground">{trip.departureTime}</p>
            <p className="text-xs text-muted-foreground my-1">{trip.duration}</p>
            <p className="font-bold text-foreground">{trip.arrivalTime}</p>
          </div>
          <div className="flex flex-col items-center pt-1">
            <div className="w-2.5 h-2.5 rounded-full border-2 border-foreground bg-background" />
            <div className="w-0.5 flex-1 bg-muted-foreground/40 min-h-[30px]" />
            <div className="w-2.5 h-2.5 rounded-full border-2 border-foreground bg-background" />
          </div>
          <div className="flex flex-col justify-between min-h-[50px] text-sm">
            <p className="font-semibold text-foreground">{trip.departure}</p>
            <p className="font-semibold text-foreground">{trip.destination}</p>
          </div>
        </div>
        <div className="text-right">
          {trip.status === "full" ? (
            <span className="font-black text-lg text-muted-foreground italic">Complet</span>
          ) : (
            <span className="font-black text-lg text-foreground">{trip.price.toLocaleString()}<span className="text-xs font-semibold ml-0.5">FDJ</span></span>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2 mt-3 pt-2 border-t border-border">
        <Avatar className="w-7 h-7">
          <AvatarFallback className="text-[10px] bg-primary/10 text-primary font-semibold">{initials}</AvatarFallback>
        </Avatar>
        <span className="text-sm font-medium text-foreground">{trip.driver.name}</span>
        <div className="flex items-center gap-0.5 text-xs">
          <Star className="w-3.5 h-3.5 fill-primary text-primary" />
          <span>{trip.driver.rating}</span>
        </div>
        <div className="flex items-center gap-1.5 ml-auto">
          {trip.driver.superDriver && <Zap className="w-3.5 h-3.5 text-primary" />}
          {trip.preferences.maxBackSeat <= 2 && <Users className="w-3.5 h-3.5 text-muted-foreground" />}
        </div>
      </div>
    </div>
  );
};

const PriceMarker = ({ trip, isSelected, onClick }: { trip: Trip; isSelected: boolean; onClick: () => void }) => {
  const initials = trip.driver.name.split(" ").map(n => n[0]).join("");
  const label = trip.status === "full" ? "Complet" : `${trip.price.toLocaleString()} FDJ`;

  return (
    <div onClick={onClick} className="flex items-center gap-1.5 cursor-pointer" style={{ transform: "translate(-50%, -50%)" }}>
      <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-[11px] font-bold border-2 border-white shadow-md">
        {initials}
      </div>
      <div className={`px-2.5 py-1 rounded-full text-[13px] font-extrabold shadow-md whitespace-nowrap ${
        isSelected ? "bg-primary text-primary-foreground" : "bg-card text-foreground border border-border"
      }`}>
        {label}
      </div>
    </div>
  );
};

const SearchResultsMap = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const mapRef = useRef<MapRef>(null);
  const [selectedTrip, setSelectedTrip] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"departures" | "arrivals">("departures");
  const [popupTrip, setPopupTrip] = useState<Trip | null>(null);

  const departure = searchParams.get("from") || "Djibouti-ville";
  const destination = searchParams.get("to") || "Tadjourah";

  const handleClose = () => {
    navigate(`/search?from=${encodeURIComponent(departure)}&to=${encodeURIComponent(destination)}`);
  };

  // Fly to selected trip
  useEffect(() => {
    if (!selectedTrip || !mapRef.current) return;
    const trip = mockTrips.find(t => t.id === selectedTrip);
    if (!trip) return;
    const dep = cityCoords[trip.departure];
    const dest = cityCoords[trip.destination];
    if (dep && dest) {
      mapRef.current.flyTo({
        center: [(dep[0] + dest[0]) / 2, (dep[1] + dest[1]) / 2],
        zoom: 9.5,
        duration: 800,
      });
    }
  }, [selectedTrip]);

  // Selected route line GeoJSON
  const selectedRouteGeoJSON = useMemo(() => {
    if (!selectedTrip) return null;
    const trip = mockTrips.find(t => t.id === selectedTrip);
    if (!trip) return null;
    const dep = cityCoords[trip.departure];
    const dest = cityCoords[trip.destination];
    if (!dep || !dest) return null;
    return {
      type: "Feature" as const,
      properties: {},
      geometry: { type: "LineString" as const, coordinates: [dep, dest] },
    };
  }, [selectedTrip]);

  return (
    <div className="h-screen flex flex-col bg-background">
      {/* Top bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-background shrink-0">
        <button onClick={handleClose} className="p-1.5 hover:bg-muted rounded-lg transition-colors">
          <X className="w-6 h-6 text-foreground" />
        </button>
        <div className="text-center">
          <p className="font-bold text-foreground text-sm">Aujourd'hui</p>
          <p className="text-xs text-muted-foreground">{departure} → {destination}</p>
        </div>
        <span className="text-xs text-muted-foreground">{mockTrips.length} trajets disponibles</span>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Trip list sidebar */}
        <div className="w-96 shrink-0 border-r border-border overflow-y-auto p-4 space-y-3 bg-secondary">
          {mockTrips.map(trip => (
            <Link key={trip.id} to={`/trip/${trip.id}`} className="block">
              <CompactTripCard
                trip={trip}
                isSelected={selectedTrip === trip.id}
                onClick={() => setSelectedTrip(trip.id)}
              />
            </Link>
          ))}
        </div>

        {/* Map area */}
        <div className="flex-1 relative">
          {/* View mode toggle */}
          <div className="absolute top-4 left-4 z-10 flex flex-col gap-2">
            <button
              onClick={() => setViewMode("departures")}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm transition-colors shadow-md ${viewMode === "departures" ? "bg-primary text-primary-foreground" : "bg-card text-foreground border border-border"}`}
            >
              <div className={`w-3 h-3 rounded-full border-2 ${viewMode === "departures" ? "border-primary-foreground" : "border-muted-foreground"}`}>
                {viewMode === "departures" && <div className="w-full h-full rounded-full bg-primary-foreground scale-50" />}
              </div>
              Départs
            </button>
            <button
              onClick={() => setViewMode("arrivals")}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-full font-semibold text-sm transition-colors shadow-md ${viewMode === "arrivals" ? "bg-primary text-primary-foreground" : "bg-card text-foreground border border-border"}`}
            >
              <div className={`w-3 h-3 rounded-full border-2 ${viewMode === "arrivals" ? "border-primary-foreground" : "border-muted-foreground"}`}>
                {viewMode === "arrivals" && <div className="w-full h-full rounded-full bg-primary-foreground scale-50" />}
              </div>
              Arrivées
            </button>
          </div>

          {/* Load more */}
          <div className="absolute top-4 right-4 z-10">
            <button className="bg-primary text-primary-foreground px-5 py-2.5 rounded-full font-semibold text-sm shadow-lg hover:opacity-90 transition-opacity">
              Charger plus de trajets
            </button>
          </div>

          <Map
            ref={mapRef}
            mapboxAccessToken={MAPBOX_TOKEN}
            initialViewState={{
              longitude: 42.95,
              latitude: 11.55,
              zoom: 7.5,
            }}
            style={{ width: "100%", height: "100%" }}
            mapStyle="mapbox://styles/mapbox/streets-v12"
            maxBounds={[[40.5, 10.5], [44.0, 13.0]]}
          >
            {/* Selected route line */}
            {selectedRouteGeoJSON && (
              <Source id="selected-route" type="geojson" data={selectedRouteGeoJSON}>
                <Layer
                  id="selected-route-line"
                  type="line"
                  paint={{
                    "line-color": "#3b82f6",
                    "line-width": 3,
                    "line-dasharray": [2, 2],
                    "line-opacity": 0.7,
                  }}
                />
              </Source>
            )}

            {/* Trip markers */}
            {mockTrips.map(trip => {
              const depCoords = cityCoords[trip.departure];
              const destCoords = cityCoords[trip.destination];
              if (!depCoords || !destCoords) return null;
              const markerCoords = viewMode === "departures" ? depCoords : destCoords;
              const isSelected = selectedTrip === trip.id;

              return (
                <Marker
                  key={trip.id}
                  longitude={markerCoords[0]}
                  latitude={markerCoords[1]}
                  anchor="center"
                >
                  <PriceMarker trip={trip} isSelected={isSelected} onClick={() => setSelectedTrip(trip.id)} />
                </Marker>
              );
            })}
          </Map>
        </div>
      </div>
    </div>
  );
};

export default SearchResultsMap;
