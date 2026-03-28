import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import Map, { Marker, Source, Layer } from "react-map-gl";
import type { MapRef } from "react-map-gl";
import "mapbox-gl/dist/mapbox-gl.css";
import { Button } from "@/components/ui/button";
import {
  Navigation, Clock, CheckCircle, Phone, ArrowLeft,
  Users, Loader2, MapPin, Wifi, WifiOff, Route,
  Smartphone, AlertCircle
} from "lucide-react";
import { MAPBOX_TOKEN, haversine } from "@/lib/mapbox";
import { useToast } from "@/hooks/use-toast";

// ─── CONFIG ────────────────────────────────────────────────────────────────────
import { API_BASE_URL } from "@/config";
const API_BASE = API_BASE_URL;
const POLLING_INTERVAL_MS = 3000;
const STATUS_POLLING_MS   = 4000;

// ─── Fonction utilitaire pour l'authentification ──────────────────────────────
const getToken = () =>
  localStorage.getItem("token") ??
  localStorage.getItem("authToken") ??
  localStorage.getItem("jwt") ??
  "";

const getAuthHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}`,
});

// Bounding box Djibouti
const DJ = { minLng: 41.5, maxLng: 44.0, minLat: 10.5, maxLat: 13.0 };
const inDjibouti = (lng: number, lat: number) =>
  lng >= DJ.minLng && lng <= DJ.maxLng &&
  lat >= DJ.minLat && lat <= DJ.maxLat;

// ─── DÉTECTION MOBILE ─────────────────────────────────────────────────────────
// Vérifie si l'appareil est un vrai smartphone/tablette avec puce GPS
function detectMobile(): boolean {
  // User-agent mobile
  const uaMobile = /Android|iPhone|iPad|iPod|BlackBerry|Windows Phone/i.test(navigator.userAgent);
  // Écran tactile (maxTouchPoints > 1)
  const hasTouch = navigator.maxTouchPoints > 1;
  // Petite largeur d'écran (tablette/téléphone)
  const smallScreen = window.innerWidth <= 1024;
  return uaMobile || (hasTouch && smallScreen);
}

// ─── VILLES [lng, lat] ────────────────────────────────────────────────────────
const cityCoords: Record<string, [number, number]> = {
  "Djibouti-ville": [43.1450, 11.5880],
  "Tadjourah":      [42.8833, 11.7833],
  "Obock":          [43.2870, 11.9720],
  "Dikhil":         [42.3700, 11.1060],
  "Ali Sabieh":     [42.7125, 11.1559],
  "Arta":           [42.8470, 11.5230],
  "Lac Assal":      [42.4000, 11.5500],
};

const geofenceZones = [
  { name: "Arta",       coords: [42.847,  11.523]  as [number, number], radius: 8 },
  { name: "PK50",       coords: [42.95,   11.55]   as [number, number], radius: 5 },
  { name: "Tadjourah",  coords: [42.8833, 11.7833] as [number, number], radius: 8 },
  { name: "Dikhil",     coords: [42.37,   11.106]  as [number, number], radius: 8 },
  { name: "Ali Sabieh", coords: [42.7125, 11.1559] as [number, number], radius: 8 },
];

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function calcBearing(start: [number, number], end: [number, number]): number {
  const r = (d: number) => (d * Math.PI) / 180;
  const y = Math.sin(r(end[0] - start[0])) * Math.cos(r(end[1]));
  const x = Math.cos(r(start[1])) * Math.sin(r(end[1])) -
            Math.sin(r(start[1])) * Math.cos(r(end[1])) * Math.cos(r(end[0] - start[0]));
  return (Math.atan2(y, x) * 180) / Math.PI;
}

async function fetchRoadRoute(
  from: [number, number], to: [number, number], token: string
): Promise<[number, number][] | null> {
  try {
    const url = `https://api.mapbox.com/directions/v5/mapbox/driving/`
      + `${from[0]},${from[1]};${to[0]},${to[1]}`
      + `?geometries=geojson&overview=full&access_token=${token}`;
    const data = await (await fetch(url)).json();
    return data.routes?.[0]?.geometry?.coordinates ?? null;
  } catch { return null; }
}

// ─── ÉCRAN DE BLOCAGE PC ──────────────────────────────────────────────────────
const BlockedOnPC = ({ tripDepart, tripDest, onBack }: {
  tripDepart: string; tripDest: string; onBack: () => void;
}) => (
  <div className="h-screen flex flex-col items-center justify-center bg-secondary px-6 text-center gap-6">
    <div className="w-20 h-20 rounded-full bg-orange-100 flex items-center justify-center">
      <Smartphone className="w-10 h-10 text-orange-500" />
    </div>
    <div>
      <h1 className="text-2xl font-black text-foreground mb-2">Application mobile requise</h1>
      <p className="text-muted-foreground text-sm leading-relaxed max-w-xs">
        Le mode conducteur nécessite un GPS intégré.<br />
        Ouvrez cette page sur votre smartphone pour démarrer le trajet.
      </p>
    </div>
    <div className="bg-card border rounded-2xl p-4 w-full max-w-xs">
      <p className="text-xs text-muted-foreground mb-1">Trajet</p>
      <p className="font-bold">{tripDepart} → {tripDest}</p>
    </div>
    <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 w-full max-w-xs text-left">
      <p className="text-xs font-bold text-blue-700 mb-1">Comment faire ?</p>
      <p className="text-xs text-blue-600">
        Copiez l'URL de cette page et ouvrez-la sur votre téléphone.
      </p>
    </div>
    <Button variant="outline" onClick={onBack} className="w-full max-w-xs">
      <ArrowLeft className="w-4 h-4 mr-2" /> Retour
    </Button>
  </div>
);

// ─── COMPOSANT PRINCIPAL ──────────────────────────────────────────────────────
const TripLive = () => {
  const { tripId }     = useParams<{ tripId: string }>();
  const [searchParams] = useSearchParams();
  const role           = (searchParams.get("role") || "passenger") as "driver" | "passenger";
  const navigate       = useNavigate();
  const { toast }      = useToast();
  const mapRef         = useRef<MapRef>(null);
  const initRef        = useRef(false);

  // ── State ──────────────────────────────────────────────────────────────────
  const [trip, setTrip]                     = useState<any>(null);
  const [loading, setLoading]               = useState(true);
  const [status, setStatus]                 = useState<"waiting" | "started" | "ended">("waiting");
  const [vehiclePos, setVehiclePos]         = useState<[number, number] | null>(null);
  const [notifiedZones, setNotifiedZones]   = useState<Set<string>>(new Set());
  const [showPassengers, setShowPassengers] = useState(false);
  const [gpsOnline, setGpsOnline]           = useState(true);
  const [speedKmh, setSpeedKmh]             = useState(0);
  // true = conducteur sur PC → écran de blocage
  const [blockedPC, setBlockedPC]           = useState(false);
  // "checking" pendant la vérif GPS au démarrage
  const [gpsChecking, setGpsChecking]       = useState(false);

  // ── Route réelle ──────────────────────────────────────────────────────────
  const [roadCoords, setRoadCoords]         = useState<[number, number][] | null>(null);
  const [routeLoading, setRouteLoading]     = useState(false);

  // ── Refs ──────────────────────────────────────────────────────────────────
  const prevGpsRef = useRef<{ pos: [number, number]; time: number } | null>(null);

  // ── Villes ────────────────────────────────────────────────────────────────
  const from = useMemo<[number, number]>(
    () => cityCoords[trip?.depart] ?? [43.1450, 11.5880], [trip?.depart]);
  const to = useMemo<[number, number]>(
    () => cityCoords[trip?.destination] ?? [42.8833, 11.7833], [trip?.destination]);

  const effectivePos: [number, number] = vehiclePos ?? from;

  // ── GeoJSON route ──────────────────────────────────────────────────────────
  const routeGeoJSON = useMemo(() => ({
    type: "Feature" as const, properties: {},
    geometry: {
      type: "LineString" as const,
      coordinates: roadCoords?.length ? roadCoords : [from, to],
    },
  }), [roadCoords, from, to]);

  // ── Bearing : cherche le prochain point de route devant le véhicule ───────
  // On cherche le point de la route le plus proche mais DEVANT (pas déjà passé)
  const vehicleBearing = useMemo(() => {
    const pts = roadCoords?.length ? roadCoords : [from, to];
    if (pts.length < 2) return 0;

    // Trouver l'index du segment le plus proche
    let closestIdx = 0, minDist = Infinity;
    pts.forEach((pt, i) => {
      const d = haversine([effectivePos[1], effectivePos[0]], [pt[1], pt[0]]);
      if (d < minDist) { minDist = d; closestIdx = i; }
    });

    // Prendre le point SUIVANT pour que la flèche pointe vers l'avant
    const nextIdx = Math.min(closestIdx + 1, pts.length - 1);
    return calcBearing(effectivePos, pts[nextIdx]);
  }, [effectivePos, roadCoords, from, to]);

  // ── Distance restante (le long de la route, pas à vol d'oiseau) ───────────
  // On somme les segments restants depuis la position actuelle
  const remainingKm = useMemo(() => {
    if (!roadCoords || roadCoords.length < 2) {
      return haversine([effectivePos[1], effectivePos[0]], [to[1], to[0]]);
    }

    // Trouver le segment le plus proche
    let closestIdx = 0, minDist = Infinity;
    roadCoords.forEach((pt, i) => {
      const d = haversine([effectivePos[1], effectivePos[0]], [pt[1], pt[0]]);
      if (d < minDist) { minDist = d; closestIdx = i; }
    });

    // Sommer les distances des segments restants
    let total = haversine(
      [effectivePos[1], effectivePos[0]],
      [roadCoords[closestIdx][1], roadCoords[closestIdx][0]]
    );
    for (let i = closestIdx; i < roadCoords.length - 1; i++) {
      total += haversine(
        [roadCoords[i][1], roadCoords[i][0]],
        [roadCoords[i+1][1], roadCoords[i+1][0]]
      );
    }
    return total;
  }, [effectivePos, roadCoords, to]);

  const etaMinutes = useMemo(() => {
    const s = speedKmh > 5 ? speedKmh : 60;
    return Math.round((remainingKm / s) * 60);
  }, [remainingKm, speedKmh]);

  // ══════════════════════════════════════════════════════════════════════════════
  // 1. CHARGEMENT TRAJET
  // ══════════════════════════════════════════════════════════════════════════════
  useEffect(() => {
    if (!tripId) return;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/trips/${tripId}`, { headers: getAuthHeaders() });
        if (!res.ok) throw new Error(`Erreur ${res.status}`);
        const data = await res.json();
        setTrip(data.data ?? data);
        const statut = data.data?.statut || data.statut;
        if (statut === "en_cours") setStatus("started");
        if (statut === "termine")  setStatus("ended");
      } catch (err: any) {
        console.error("Erreur chargement trajet:", err);
        toast({ title: "Erreur", description: "Impossible de charger le trajet", variant: "destructive" });
      } finally { setLoading(false); }
    })();
  }, [tripId, toast]);

  // ══════════════════════════════════════════════════════════════════════════════
  // 2. ROUTE RÉELLE (Mapbox Directions)
  // ══════════════════════════════════════════════════════════════════════════════
  useEffect(() => {
    if (!trip || roadCoords !== null) return;
    (async () => {
      setRouteLoading(true);
      const coords = await fetchRoadRoute(from, to, MAPBOX_TOKEN);
      setRoadCoords(coords?.length ? coords : [from, to]);
      setRouteLoading(false);
    })();
  }, [trip, from, to, roadCoords]);

  // ══════════════════════════════════════════════════════════════════════════════
  // 3. INITIALISATION POSITION
  // ══════════════════════════════════════════════════════════════════════════════
  useEffect(() => {
    if (!trip || initRef.current) return;
    initRef.current = true;
    const lng = trip.longitude_actuelle, lat = trip.latitude_actuelle;
    // Si une position GPS valide existe en DB, on l'utilise (reprise de trajet)
    setVehiclePos(lng && lat && inDjibouti(lng, lat) ? [lng, lat] : from);
  }, [trip, from]);

  // ══════════════════════════════════════════════════════════════════════════════
  // 4. CONDUCTEUR GPS RÉEL — watchPosition mobile
  //    Seul le conducteur envoie sa position. Le passager ne fait que recevoir.
  // ══════════════════════════════════════════════════════════════════════════════
  useEffect(() => {
    if (role !== "driver" || status !== "started") return;

    const watchId = navigator.geolocation.watchPosition(
      async (pos) => {
        const lng = pos.coords.longitude;
        const lat = pos.coords.latitude;

        // Rejeter silencieusement les positions hors Djibouti
        // (ne devrait pas arriver en prod mobile, mais sécurité supplémentaire)
        if (!inDjibouti(lng, lat)) return;

        const newPos: [number, number] = [lng, lat];
        const now = Date.now();

        // ── Vitesse : priorité à la valeur native du GPS ──────────────────────
        if (pos.coords.speed !== null && pos.coords.speed >= 0) {
          // pos.coords.speed = m/s → km/h
          setSpeedKmh(Math.round(pos.coords.speed * 3.6));
        } else if (prevGpsRef.current) {
          // Calcul différentiel si l'API GPS ne fournit pas la vitesse
          const d = haversine(
            [prevGpsRef.current.pos[1], prevGpsRef.current.pos[0]],
            [lat, lng]
          );
          const h = (now - prevGpsRef.current.time) / 3_600_000;
          if (h > 0 && d / h < 200) setSpeedKmh(Math.round(d / h));
        }

        prevGpsRef.current = { pos: newPos, time: now };
        setVehiclePos(newPos);
        setGpsOnline(true);

        // ── Envoi au serveur → les passagers verront le mouvement ─────────────
        try {
          const res = await fetch(`${API_BASE}/trips/${tripId}/location`, {
            method: "PATCH",
            headers: getAuthHeaders(),
            body: JSON.stringify({ latitude: lat, longitude: lng }),
          });
          if (!res.ok) throw new Error(`${res.status}`);
          setGpsOnline(true);
        } catch (err: any) {
          console.warn("Envoi position échoué:", err);
          setGpsOnline(false);
        }
      },
      (err) => {
        setGpsOnline(false);
        console.error("GPS error:", err.code, err.message);
        toast({
          title: "GPS indisponible",
          description: "Vérifiez que le GPS est activé sur votre téléphone",
          variant: "destructive",
        });
      },
      {
        enableHighAccuracy: true, // Utilise la puce GPS, pas le Wi-Fi/IP
        maximumAge: 3000,         // Accepte une position vieille de max 3s
        timeout: 10000,           // Abandon après 10s sans signal
      }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [role, status, tripId, toast]);

  // ══════════════════════════════════════════════════════════════════════════════
  // 5. PASSAGER : polling position depuis la DB
  //    Le passager ne touche pas au GPS — il lit juste ce que le conducteur envoie
  // ══════════════════════════════════════════════════════════════════════════════
  useEffect(() => {
    if (role !== "passenger" || status !== "started") return;

    const iv = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE}/trips/${tripId}`, { headers: getAuthHeaders() });
        if (!res.ok) throw new Error(`${res.status}`);
        const data = await res.json();
        const tripData = data.data ?? data;
        const lng = tripData.longitude_actuelle, lat = tripData.latitude_actuelle;
        if (!lng || !lat || !inDjibouti(lng, lat)) return;

        const newPos: [number, number] = [lng, lat];
        const now = Date.now();

        // Calcul vitesse depuis l'évolution de la position en DB
        if (prevGpsRef.current) {
          const d = haversine(
            [prevGpsRef.current.pos[1], prevGpsRef.current.pos[0]],
            [lat, lng]
          );
          const h = (now - prevGpsRef.current.time) / 3_600_000;
          if (h > 0 && d / h < 200) setSpeedKmh(Math.round(d / h));
        }

        prevGpsRef.current = { pos: newPos, time: now };
        setVehiclePos(newPos);
      } catch (err: any) {
        console.warn("Polling position échoué:", err);
      }
    }, POLLING_INTERVAL_MS);

    return () => clearInterval(iv);
  }, [role, status, tripId]);

  // ══════════════════════════════════════════════════════════════════════════════
  // 6. PASSAGER : polling statut
  // ══════════════════════════════════════════════════════════════════════════════
  useEffect(() => {
    if (role !== "passenger") return;

    const iv = setInterval(async () => {
      try {
        const res = await fetch(`${API_BASE}/trips/${tripId}`, { headers: getAuthHeaders() });
        if (!res.ok) throw new Error(`${res.status}`);
        const data = await res.json();
        const tripData = data.data ?? data;
        const tripStatut = tripData.statut;
        if (tripStatut === "en_cours" && status === "waiting") {
          setStatus("started");
          toast({ title: "🚗 Trajet démarré !", description: "Le conducteur a démarré le voyage" });
        }
        if (tripStatut === "termine" && status !== "ended") {
          setStatus("ended");
          toast({ title: "✅ Voyage terminé !", description: "Vous êtes arrivé à destination" });
        }
      } catch (err: any) {
        console.warn("Polling statut échoué:", err);
      }
    }, STATUS_POLLING_MS);

    return () => clearInterval(iv);
  }, [role, status, tripId, toast]);

  // ══════════════════════════════════════════════════════════════════════════════
  // 7. GEOFENCING
  // ══════════════════════════════════════════════════════════════════════════════
  useEffect(() => {
    if (status !== "started") return;
    geofenceZones.forEach((zone) => {
      if (notifiedZones.has(zone.name)) return;
      const d = haversine(
        [effectivePos[1], effectivePos[0]],
        [zone.coords[1], zone.coords[0]]
      );
      if (d <= zone.radius) {
        setNotifiedZones(p => new Set(p).add(zone.name));
        toast({
          title: `📍 Zone de ${zone.name}`,
          description: role === "passenger"
            ? `Le véhicule approche de ${zone.name}`
            : `Vous approchez de ${zone.name}`,
        });
      }
    });
  }, [effectivePos, status, notifiedZones, role, toast]);

  // ══════════════════════════════════════════════════════════════════════════════
  // 8. CENTRAGE CARTE AUTO
  // ══════════════════════════════════════════════════════════════════════════════
  useEffect(() => {
    if (status !== "started" || !mapRef.current) return;
    if (!inDjibouti(effectivePos[0], effectivePos[1])) return;
    mapRef.current.easeTo({
      center: [effectivePos[0], effectivePos[1]],
      duration: 800, zoom: 14, pitch: 45, essential: true,
    });
  }, [effectivePos, status]);

  // ══════════════════════════════════════════════════════════════════════════════
  // 9. DÉMARRER LE TRAJET — avec vérification GPS obligatoire
  // ══════════════════════════════════════════════════════════════════════════════
  const startTrip = useCallback(async () => {
    if (role !== "driver") return;

    // ── Étape 1 : vérifier que c'est un mobile ────────────────────────────────
    if (!detectMobile()) {
      setBlockedPC(true);
      return;
    }

    // ── Étape 2 : vérifier que le GPS est disponible et dans Djibouti ─────────
    setGpsChecking(true);
    try {
      await new Promise<void>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            if (inDjibouti(pos.coords.longitude, pos.coords.latitude)) {
              resolve();
            } else {
              // GPS actif mais position hors Djibouti (très rare sur mobile)
              // On laisse quand même démarrer — watchPosition corrigera
              resolve();
            }
          },
          (err) => reject(err),
          { enableHighAccuracy: true, timeout: 8000 }
        );
      });
    } catch {
      setGpsChecking(false);
      toast({
        title: "GPS requis",
        description: "Activez le GPS de votre téléphone pour démarrer le trajet",
        variant: "destructive",
      });
      return;
    }

    setGpsChecking(false);

    // ── Étape 3 : démarrer en DB ──────────────────────────────────────────────
    try {
      const res = await fetch(`${API_BASE}/trips/${tripId}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          prix: trip.prix, places: trip.places,
          heure_depart: trip.heure_depart, statut: "en_cours",
        }),
      });
      if (!res.ok) throw new Error(`${res.status}`);
      setStatus("started");
      toast({ title: "🚗 Trajet démarré !", description: `En cours vers ${trip?.destination}` });
      mapRef.current?.flyTo({ center: from, zoom: 12, duration: 1500 });
    } catch (err: any) {
      console.error("Erreur démarrage trajet:", err);
      toast({ title: "Erreur", description: "Impossible de démarrer", variant: "destructive" });
    }
  }, [trip, tripId, from, role, toast]);

  const endTrip = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/trips/${tripId}`, {
        method: "PUT",
        headers: getAuthHeaders(),
        body: JSON.stringify({
          prix: trip.prix, places: trip.places,
          heure_depart: trip.heure_depart, statut: "termine",
        }),
      });
      if (!res.ok) throw new Error(`${res.status}`);
      setStatus("ended");
      toast({ title: "✅ Voyage terminé !", description: "Le trajet est désormais clôturé." });
    } catch (err: any) {
      console.error("Erreur fin trajet:", err);
      toast({ title: "Erreur", description: "Impossible de terminer", variant: "destructive" });
    }
  }, [trip, tripId, toast]);

  // ─── RENDER ────────────────────────────────────────────────────────────────
  if (loading) return (
    <div className="h-screen flex items-center justify-center bg-secondary">
      <Loader2 className="animate-spin w-8 h-8 text-primary" />
    </div>
  );
  if (!trip) return (
    <div className="h-screen flex items-center justify-center bg-secondary text-muted-foreground">
      Trajet introuvable
    </div>
  );

  // Écran de blocage PC pour le conducteur
  if (blockedPC && role === "driver") return (
    <BlockedOnPC
      tripDepart={trip.depart}
      tripDest={trip.destination}
      onBack={() => navigate(-1)}
    />
  );

  return (
    <div className="h-screen flex flex-col bg-secondary overflow-hidden">

      {/* ── Header ── */}
      <div className="bg-card border-b px-4 py-3 flex items-center gap-3 z-10 shadow-sm shrink-0">
        <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="flex-1 min-w-0">
          <p className="font-bold text-sm truncate">{trip.depart} → {trip.destination}</p>
          <p className="text-xs text-muted-foreground">
            {role === "driver" ? "Mode Conducteur" : `Conducteur : ${trip.prenom} ${trip.nom}`}
          </p>
        </div>
        <div className="flex gap-2 items-center">
          {routeLoading && (
            <div className="flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-700">
              <Loader2 className="w-3 h-3 animate-spin" /> Route...
            </div>
          )}
          {!routeLoading && roadCoords && roadCoords.length > 2 && (
            <div className="flex items-center gap-1 text-xs px-2 py-1 rounded-full bg-blue-50 text-blue-600">
              <Route className="w-3 h-3" /> Route réelle
            </div>
          )}
          {role === "driver" && status === "started" && (
            <div className={`flex items-center gap-1 text-xs px-2 py-1 rounded-full ${gpsOnline ? "bg-green-100 text-green-700" : "bg-red-100 text-red-600"}`}>
              {gpsOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
              GPS
            </div>
          )}
          {status === "started" && (
            <>
              <button onClick={() => setShowPassengers(!showPassengers)} className="p-2 rounded-full bg-secondary hover:bg-border transition-colors">
                <Users className="w-4 h-4" />
              </button>
              <a href={`tel:${trip.telephone}`} className="p-2 rounded-full bg-primary text-primary-foreground hover:opacity-90">
                <Phone className="w-4 h-4" />
              </a>
            </>
          )}
        </div>
      </div>

      {/* ── Carte ── */}
      <div className="flex-1 relative min-h-0">
        <Map
          ref={mapRef}
          mapboxAccessToken={MAPBOX_TOKEN}
          initialViewState={{
            longitude: (from[0] + to[0]) / 2,
            latitude:  (from[1] + to[1]) / 2,
            zoom: 8.5,
          }}
          style={{ width: "100%", height: "100%" }}
          mapStyle="mapbox://styles/mapbox/outdoors-v12"
          maxBounds={[[40.5, 10.0], [44.5, 13.5]]}
        >
          {/* Route réelle */}
          <Source id="route" type="geojson" data={routeGeoJSON}>
            <Layer id="route-bg" type="line"
              layout={{ "line-join": "round", "line-cap": "round" }}
              paint={{ "line-color": "#93c5fd", "line-width": 8, "line-opacity": 0.4 }}
            />
            <Layer id="route-main" type="line"
              layout={{ "line-join": "round", "line-cap": "round" }}
              paint={{ "line-color": "#2563eb", "line-width": 4, "line-opacity": 1 }}
            />
          </Source>

          {/* Départ */}
          <Marker longitude={from[0]} latitude={from[1]} anchor="bottom">
            <div className="flex flex-col items-center">
              <div className="w-5 h-5 rounded-full bg-green-500 border-2 border-white shadow-lg" />
              <div className="text-[9px] font-bold bg-white/90 px-1 rounded shadow mt-0.5">{trip.depart}</div>
            </div>
          </Marker>

          {/* Arrivée */}
          <Marker longitude={to[0]} latitude={to[1]} anchor="bottom">
            <div className="flex flex-col items-center">
              <MapPin className="w-6 h-6 text-red-500 drop-shadow" />
              <div className="text-[9px] font-bold bg-white/90 px-1 rounded shadow mt-0.5">{trip.destination}</div>
            </div>
          </Marker>

          {/* Véhicule — affiché uniquement si position GPS valide dans Djibouti */}
          {status === "started" && vehiclePos && inDjibouti(vehiclePos[0], vehiclePos[1]) && (
            <Marker
              longitude={vehiclePos[0]}
              latitude={vehiclePos[1]}
              anchor="center"
            >
              <div
                className="w-12 h-12 rounded-full bg-primary border-[3px] border-white shadow-2xl flex items-center justify-center"
                style={{
                  transform: `rotate(${vehicleBearing}deg)`,
                  // Transition fluide — le marqueur glisse vers la nouvelle position
                  transition: "transform 0.6s ease",
                }}
              >
                <Navigation className="w-6 h-6 text-white fill-current rotate-90" />
              </div>
            </Marker>
          )}
        </Map>

        {/* HUD */}
        {status === "started" && (
          <div className="absolute top-4 left-4 right-4 z-10 pointer-events-none">
            <div className="bg-card/95 backdrop-blur border rounded-2xl p-3 shadow-lg flex justify-around text-center">
              <div>
                <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wide">Distance</p>
                <p className="text-base font-black">{remainingKm.toFixed(1)} km</p>
              </div>
              <div className="w-px bg-border" />
              <div>
                <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wide">Arrivée est.</p>
                <p className="text-base font-black text-primary">{etaMinutes} min</p>
              </div>
              <div className="w-px bg-border" />
              <div>
                <p className="text-[9px] text-muted-foreground uppercase font-bold tracking-wide">Vitesse</p>
                <p className="text-base font-black">
                  {speedKmh > 0 ? `${speedKmh} km/h` : "— km/h"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Passagers */}
        {showPassengers && trip.reservations && (
          <div className="absolute bottom-0 left-0 right-0 z-10 bg-card/95 backdrop-blur border-t p-4 rounded-t-2xl">
            <h3 className="font-bold text-sm mb-2">Passagers ({trip.reservations.length})</h3>
            {trip.reservations.map((r: any, i: number) => (
              <div key={i} className="flex items-center gap-2 py-1.5 border-b last:border-0">
                <div className="w-7 h-7 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold">{r.prenom?.[0]}</div>
                <span className="text-sm">{r.prenom} {r.nom}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Contrôles ── */}
      <div className="bg-card border-t p-5 z-10 rounded-t-3xl shadow-2xl shrink-0">

        {status === "waiting" && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 p-4 rounded-2xl bg-secondary/50">
              <Clock className="w-6 h-6 text-primary shrink-0" />
              <div>
                <p className="font-bold text-sm">Départ prévu à {trip.heure_depart}</p>
                <p className="text-xs text-muted-foreground">Préparez-vous pour le voyage</p>
              </div>
            </div>

            {role === "driver" ? (
              <div className="space-y-3">
                <Button
                  className="w-full h-14 rounded-2xl text-lg font-bold"
                  onClick={startTrip}
                  disabled={gpsChecking}
                >
                  {gpsChecking ? (
                    <><Loader2 className="w-5 h-5 mr-2 animate-spin" /> Vérification GPS...</>
                  ) : (
                    <><Navigation className="w-5 h-5 mr-2" /> Démarrer le trajet</>
                  )}
                </Button>
                {/* Avertissement si l'utilisateur est sur PC */}
                {!detectMobile() && (
                  <div className="flex items-center gap-2 p-3 bg-orange-50 border border-orange-200 rounded-xl text-xs text-orange-700">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    Mode conducteur disponible sur mobile uniquement
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center p-4 rounded-2xl bg-primary/5 border">
                <div className="flex items-center justify-center gap-2">
                  <span className="relative flex h-2.5 w-2.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-primary" />
                  </span>
                  <p className="text-sm font-medium">En attente du conducteur...</p>
                </div>
                <p className="text-xs text-muted-foreground mt-1">Vous serez notifié au démarrage</p>
              </div>
            )}
          </div>
        )}

        {status === "started" && (
          <div className="space-y-3">
            <div className="p-3 bg-primary/5 border border-primary/20 rounded-xl text-center">
              <p className="text-sm font-bold text-primary">{trip.depart} → {trip.destination}</p>
              <p className="text-xs text-muted-foreground mt-0.5">Trajet en cours</p>
            </div>
            {role === "driver" && (
              <Button variant="destructive" className="w-full h-12 rounded-xl font-bold" onClick={endTrip}>
                <CheckCircle className="w-4 h-4 mr-2" /> Terminer le voyage
              </Button>
            )}
          </div>
        )}

        {status === "ended" && (
          <div className="text-center space-y-5 py-4">
            <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto">
              <CheckCircle className="w-10 h-10" />
            </div>
            <div>
              <h2 className="text-xl font-black">Voyage Terminé !</h2>
              <p className="text-sm text-muted-foreground mt-1">{trip.depart} → {trip.destination}</p>
            </div>
            <Button className="w-full h-12 rounded-xl font-bold" onClick={() => navigate("/")}>
              Retour à l'accueil
            </Button>
          </div>
        )}
      </div>
    </div>
  );
};

export default TripLive;