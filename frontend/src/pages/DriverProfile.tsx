import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Star, Shield, CheckCircle, ChevronLeft, Calendar, User } from "lucide-react";
import Navbar from "@/components/Navbar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getDriverProfile } from "@/services/apiUser";

const DriverProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  const months = [
    "janvier", "février", "mars", "avril", "mai", "juin",
    "juillet", "août", "septembre", "octobre", "novembre", "décembre"
  ];

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setIsLoading(true);
        if (id) {
          const result = await getDriverProfile(id);
          if (result.success) {
            setData(result);
          }
        }
      } catch (error) {
        console.error("Erreur lors du chargement du profil:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchProfile();
  }, [id]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-secondary">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      </div>
    );
  }

  if (!data || !data.user) {
    return (
      <div className="min-h-screen flex flex-col bg-secondary">
        <Navbar />
        <div className="flex-1 flex items-center justify-center font-bold">
          Utilisateur introuvable
        </div>
      </div>
    );
  }

  const { user, reviews, stats } = data;
  const initials = `${user.prenom?.[0] || ""}${user.nom?.[0] || ""}`.toUpperCase() || "U";
  const joinDate = new Date(user.date_inscription);

  return (
    <div className="min-h-screen flex flex-col bg-secondary">
      <Navbar />
      
      <div className="flex-1 max-w-3xl mx-auto w-full px-4 py-8">
        
        {/* Bouton Retour Professionnel */}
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
            <span className="font-semibold">Retour</span>
          </div>
        </Button>

        {/* Profile header */}
        <div className="bg-card rounded-2xl border border-border p-6 mb-6 shadow-sm">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
            <Avatar className="w-24 h-24 border-2 border-primary/10">
              <AvatarImage src={user.avatar} alt={`${user.prenom} ${user.nom}`} className="object-cover" />
              <AvatarFallback className="bg-primary/10 text-primary font-bold text-3xl">{initials}</AvatarFallback>
            </Avatar>
            
            <div className="text-center md:text-left flex-1">
              <h1 className="text-2xl font-black text-foreground uppercase tracking-tight">
                {user.prenom} {user.nom}
              </h1>
              
              <div className="flex flex-wrap justify-center md:justify-start items-center gap-4 mt-2">
                <div className="flex items-center gap-1 bg-primary/5 px-2 py-1 rounded-lg border border-primary/10">
                  <Star className="w-4 h-4 fill-primary text-primary" />
                  <span className="font-bold text-primary">{stats.averageRating}</span>
                  <span className="text-xs text-muted-foreground">({stats.reviewsCount} avis)</span>
                </div>
                
                {user.verifie === 1 && (
                  <div className="flex items-center gap-1 text-xs text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg border border-emerald-100 font-bold">
                    <CheckCircle className="w-3.5 h-3.5" /> Vérifié
                  </div>
                )}
                
                {user.super_conducteur === 1 && (
                  <div className="flex items-center gap-1 text-xs text-blue-600 bg-blue-50 px-2 py-1 rounded-lg border border-blue-100 font-bold">
                    <Shield className="w-3.5 h-3.5" /> Super Conducteur
                  </div>
                )}
              </div>

              <div className="flex flex-col md:flex-row md:items-center gap-x-4 gap-y-1 mt-4 text-sm text-muted-foreground">
                <div className="flex items-center justify-center md:justify-start gap-1.5">
                  <Calendar className="w-4 h-4" />
                  <span>Membre depuis {months[joinDate.getMonth()]} {joinDate.getFullYear()}</span>
                </div>
                <div className="hidden md:block w-1.5 h-1.5 bg-border rounded-full"></div>
                <p className="font-semibold text-foreground">{stats.tripsCount} trajets effectués</p>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <div className="bg-card rounded-2xl border border-border p-6 shadow-sm mb-8">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-black text-foreground">Avis des passagers</h2>
            <div className="text-xs font-bold text-muted-foreground bg-secondary px-2 py-1 rounded">
               {reviews.length} TOTAL
            </div>
          </div>
          
          {reviews.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-center border-2 border-dashed border-border rounded-xl">
              <div className="bg-secondary p-4 rounded-full mb-4">
                <User className="w-8 h-8 text-muted-foreground/30" />
              </div>
              <p className="text-muted-foreground font-semibold uppercase text-xs tracking-widest">Aucun avis pour le moment</p>
              <p className="text-xs text-muted-foreground mt-2 px-6">Ce conducteur attend son premier retour d'expérience.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {reviews.map((review: any) => {
                const revInitials = `${review.prenom?.[0] || ""}${review.nom?.[0] || ""}`.toUpperCase();
                return (
                  <div key={review.id} className="border-b border-border pb-6 last:border-0 last:pb-0">
                    <div className="flex items-center gap-3 mb-3">
                      <Avatar className="w-10 h-10 border border-primary/5">
                        <AvatarFallback className="bg-primary/5 text-primary font-bold text-xs">{revInitials}</AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <p className="font-bold text-foreground text-sm">{review.prenom} {review.nom}</p>
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star 
                              key={s} 
                              className={`w-3 h-3 ${s <= review.note ? "fill-primary text-primary" : "text-muted-foreground/20"}`} 
                            />
                          ))}
                        </div>
                      </div>
                      <span className="text-[10px] font-bold text-muted-foreground bg-secondary px-2 py-0.5 rounded">
                        {new Date(review.date_creation).toLocaleDateString("fr-FR")}
                      </span>
                    </div>
                    <p className="text-sm text-foreground/80 leading-relaxed italic pl-1">
                      "{review.commentaire}"
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      {/* Le Footer a été retiré d'ici */}
    </div>
  );
};

export default DriverProfile;