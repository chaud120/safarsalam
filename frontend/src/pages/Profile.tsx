import { useState, useEffect, useRef } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Mail, Phone, Star, CheckCircle, Camera, Edit2, Clock, TrendingUp, Loader2, Image, X } from "lucide-react";
import Navbar from "@/components/Navbar";
import { currentUser, userStats, mockTrips } from "@/data/mockData";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { API_BASE_URL } from "@/config";
import { uploadAvatar } from "@/services/apiUser";
import { useAuth } from "@/contexts/AuthContext";

// ─── DÉTECTION MOBILE ────────────────────────────────────────────────────────
const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
                 navigator.maxTouchPoints > 1;

interface ProfileData {
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  joinedDate: string;
  rating: number;
  tripsCount: number;
  verified: boolean;
  superDriver: boolean;
  avatarUrl?: string;
}

const Profile = () => {
  const navigate = useNavigate();
  const { user, token, updateUser, isLoading } = useAuth();

  const fileInputRef   = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [tab, setTab]                           = useState<"info" | "stats" | "history">("info");
  const [editing, setEditing]                   = useState(false);
  const [isUploading, setIsUploading]           = useState(false);
  const [showPhotoOptions, setShowPhotoOptions] = useState(false);
  const [previewImage, setPreviewImage]         = useState<string | null>(null);

  const [profile, setProfile] = useState<ProfileData>(() => {
    if (user) {
      return {
        firstName:  user.prenom || "",
        lastName:   user.nom || "",
        fullName:   `${user.prenom || ""} ${user.nom || ""}`.trim() || "Utilisateur",
        email:      user.email || "",
        phone:      user.telephone || "Non renseigné",
        joinedDate: user.date_inscription || new Date().toISOString().split('T')[0],
        rating:     4.5,
        tripsCount: 0,
        verified:   user.verifie || false,
        superDriver: user.super_conducteur || false,
        avatarUrl:  user.avatar || "",
      };
    }
    return {
      firstName:  "",
      lastName:   "",
      fullName:   "Utilisateur",
      email:      "",
      phone:      "Non renseigné",
      joinedDate: new Date().toISOString().split('T')[0],
      rating:     0,
      tripsCount: 0,
      verified:   false,
      superDriver: false,
    };
  });

  useEffect(() => {
    // ✅ Ne rediriger que si chargement terminé ET pas d'authentification
    if (!isLoading && !token) {
      navigate("/login");
    }
  }, [navigate, token, isLoading]);

  const initials = profile.firstName && profile.lastName
    ? (profile.firstName[0] + profile.lastName[0]).toUpperCase()
    : profile.fullName[0]?.toUpperCase() || "U";

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    setPreviewImage(objectUrl);
    setShowPhotoOptions(false);

    setIsUploading(true);
    try {
      const result = await uploadAvatar(user!.id, file);

      if (result.success) {
        updateUser({ avatar: result.avatarUrl });
        const timestamp = Date.now();
        setProfile(prev => ({ ...prev, avatarUrl: `${result.avatarUrl}?t=${timestamp}` }));
      }
    } catch (err) {
      console.error("Erreur upload:", err);
      alert("Impossible de charger l'image.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSave = async () => {
    try {
      const response = await fetch(
        `${API_BASE_URL}/users/update-profile`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId:    user!.id,
            prenom:    profile.firstName,
            nom:       profile.lastName,
            telephone: profile.phone,
          }),
        }
      );

      const data = await response.json();

      if (data.success) {
        updateUser({
          prenom: profile.firstName,
          nom: profile.lastName,
          telephone: profile.phone,
        });

        setProfile(prev => ({
          ...prev,
          fullName: `${profile.firstName} ${profile.lastName}`.trim(),
        }));

        setEditing(false);
      } else {
        alert("❌ Erreur : " + data.message);
      }
    } catch (err) {
      console.error("Erreur mise à jour:", err);
      alert("❌ Impossible de mettre à jour le profil.");
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") handleSave();
  };

  const tabs = [
    { key: "info"     as const, label: "Profil" },
    { key: "stats"    as const, label: "Statistiques" },
    { key: "history"  as const, label: "Historique" },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-secondary/30 relative">
      <Navbar />

      <div className="flex-1 max-w-3xl mx-auto w-full px-4 py-8">

        {/* ── Header Profil ── */}
        <div className="bg-card rounded-2xl border border-border p-6 mb-6 shadow-sm">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative">
              <Avatar className="w-24 h-24 border-4 border-background shadow-md overflow-hidden">
                <AvatarImage
                  src={previewImage || profile.avatarUrl || ""}
                  className="object-cover"
                />
                <AvatarFallback className="bg-primary text-primary-foreground font-bold text-3xl">
                  {initials}
                </AvatarFallback>
              </Avatar>

              <button
                onClick={() => isMobile ? setShowPhotoOptions(true) : fileInputRef.current?.click()}
                disabled={isUploading}
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center border-2 border-background hover:scale-110 transition-transform shadow-lg disabled:opacity-70"
              >
                {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Camera className="w-4 h-4" />}
              </button>

              <input type="file"   ref={fileInputRef}   onChange={handleFileChange} className="hidden" accept="image/*" />
              <input type="file"   ref={cameraInputRef} onChange={handleFileChange} className="hidden" accept="image/*" capture="user" />
            </div>

            <div className="flex-1 text-center sm:text-left">
              <h1 className="text-2xl font-bold text-foreground">{profile.fullName}</h1>
              <div className="flex flex-wrap justify-center sm:justify-start items-center gap-3 mt-2">
                <span className="flex items-center gap-1 text-sm font-medium">
                  <Star className="w-4 h-4 fill-primary text-primary" /> {profile.rating}
                </span>
                <span className="text-sm text-muted-foreground">{profile.tripsCount} trajets</span>
                {profile.verified && (
                  <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded-full font-semibold flex items-center gap-1">
                    <CheckCircle className="w-3 h-3" /> Vérifié
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-3 italic">
                Membre depuis le {new Date(profile.joinedDate).toLocaleDateString("fr-FR", {
                  day: "numeric", month: "long", year: "numeric",
                })}
              </p>
            </div>
          </div>
        </div>

        {/* ── Modale photo — uniquement sur mobile ── */}
        {showPhotoOptions && isMobile && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-card w-full max-w-sm rounded-t-3xl sm:rounded-2xl p-6 shadow-2xl animate-in slide-in-from-bottom-10">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-lg">Photo de profil</h3>
                <button onClick={() => setShowPhotoOptions(false)} className="p-2 hover:bg-secondary rounded-full transition-colors">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex flex-col items-center gap-3 p-4 rounded-xl border-2 border-dashed border-border hover:border-primary hover:bg-primary/5 transition-all group"
                >
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors">
                    <Camera className="w-6 h-6 text-primary group-hover:text-white" />
                  </div>
                  <span className="text-sm font-semibold">Caméra</span>
                </button>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="flex flex-col items-center gap-3 p-4 rounded-xl border-2 border-dashed border-border hover:border-primary hover:bg-primary/5 transition-all group"
                >
                  <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary group-hover:text-white transition-colors">
                    <Image className="w-6 h-6 text-primary group-hover:text-white" />
                  </div>
                  <span className="text-sm font-semibold">Galerie</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── Navigation Onglets ── */}
        <div className="flex gap-1 bg-muted/50 rounded-xl p-1 mb-6 w-fit border border-border">
          {tabs.map(t => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-6 py-2 rounded-lg text-sm font-semibold transition-all ${
                tab === t.key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="space-y-6">

          {/* ── Onglet Info ── */}
          {tab === "info" && (
            <div className="bg-card rounded-2xl border border-border p-6 shadow-sm animate-in fade-in duration-300">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-bold text-lg text-foreground">Informations personnelles</h2>
                <Button
                  variant={editing ? "default" : "ghost"}
                  size="sm"
                  onClick={() => editing ? handleSave() : setEditing(true)}
                  className="rounded-full"
                >
                  {editing ? "Enregistrer" : <><Edit2 className="w-4 h-4 mr-2" /> Modifier</>}
                </Button>
              </div>

              <div className="grid gap-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Prénom</Label>
                    {editing ? (
                      <Input value={profile.firstName} onChange={e => setProfile({ ...profile, firstName: e.target.value, fullName: `${e.target.value} ${profile.lastName}` })} onKeyDown={handleKeyDown} />
                    ) : (
                      <div className="p-3 bg-secondary/20 rounded-lg text-sm font-medium">{profile.firstName}</div>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label>Nom</Label>
                    {editing ? (
                      <Input value={profile.lastName} onChange={e => setProfile({ ...profile, lastName: e.target.value, fullName: `${profile.firstName} ${e.target.value}` })} onKeyDown={handleKeyDown} />
                    ) : (
                      <div className="p-3 bg-secondary/20 rounded-lg text-sm font-medium">{profile.lastName}</div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Email</Label>
                  <div className="flex items-center gap-3 p-3 bg-muted rounded-lg text-sm text-muted-foreground italic">
                    <Mail className="w-4 h-4" /> {profile.email}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label>Téléphone</Label>
                  {editing ? (
                    <Input value={profile.phone} onChange={e => setProfile({ ...profile, phone: e.target.value })} onKeyDown={handleKeyDown} />
                  ) : (
                    <div className="flex items-center gap-3 p-3 bg-secondary/20 rounded-lg text-sm">
                      <Phone className="w-4 h-4 text-primary" /> {profile.phone}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ── Onglet Stats ── */}
          {tab === "stats" && (
            <div className="space-y-6 animate-in slide-in-from-bottom-4">
              <StatCard title="En tant que passager" stats={[
                { label: "Trajets",       value: userStats.passenger.totalTrips },
                { label: "FDJ dépensés",  value: userStats.passenger.totalSpent.toLocaleString() },
                { label: "CO₂ économisé", value: `${userStats.passenger.savedCO2}kg` },
                { label: "Favori",         value: userStats.passenger.favoriteRoute },
              ]} />
            </div>
          )}

          {/* ── Onglet Historique ── */}
          {tab === "history" && (
            <div className="space-y-3 animate-in fade-in">
              <h2 className="font-bold text-foreground px-1">Dernières activités</h2>
              {mockTrips.slice(0, 4).map(trip => (
                <Link key={trip.id} to={`/trip/${trip.id}`} className="block bg-card rounded-xl border border-border p-4 hover:border-primary/50 transition-all">
                  <div className="flex items-center justify-between">
                    <div className="space-y-1">
                      <h3 className="font-bold text-foreground">{trip.departure} → {trip.destination}</h3>
                      <p className="text-xs text-muted-foreground flex items-center gap-2">
                        <Clock className="w-3 h-3" /> {trip.date}
                      </p>
                    </div>
                    <p className="font-bold text-primary">{trip.price.toLocaleString()} FDJ</p>
                  </div>
                </Link>
              ))}
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

const StatCard = ({ title, stats }: { title: string; stats: any[] }) => (
  <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
    <h2 className="font-bold text-foreground mb-6 flex items-center gap-2">
      <TrendingUp className="w-4 h-4 text-primary" /> {title}
    </h2>
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
      {stats.map((s, i) => (
        <div key={i} className="space-y-1">
          <p className="text-2xl font-black text-primary">{s.value}</p>
          <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">{s.label}</p>
        </div>
      ))}
    </div>
  </div>
);

export default Profile;