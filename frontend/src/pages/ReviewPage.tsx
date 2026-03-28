import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Star, CheckCircle, Loader2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { createEvaluation } from "@/services/apiEvaluation";
import { getTrajetById } from "@/services/apiTrajet";

interface TripData {
  id: string;
  depart: string;
  destination: string;
  date_trajet: string;
  heure_depart: string;
  prenom: string;
  nom: string;
}

interface UserData {
  id: string;
  prenom: string;
  nom: string;
  email: string;
}

const ReviewPage = () => {
  const { tripId, userId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { user } = useAuth();

  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [trip, setTrip] = useState<TripData | null>(null);
  const [toReview, setToReview] = useState<UserData | null>(null);

  // Charger les données du trajet et de l'utilisateur
  useEffect(() => {
    const loadData = async () => {
      try {
        if (!tripId || !userId) {
          toast({
            title: "Erreur",
            description: "Identifiants du trajet ou utilisateur manquants.",
            variant: "destructive",
          });
          setLoading(false);
          return;
        }

        // Récupérer les infos du trajet
        const tripData = await getTrajetById(tripId);
        if (!tripData || tripData.error) {
          throw new Error("Trajet introuvable");
        }
        setTrip(tripData);

        // Créer un objet user depuis les données du trajet (conducteur)
        if (tripData.id) {
          setToReview({
            id: tripData.conducteur_id || userId,
            prenom: tripData.prenom,
            nom: tripData.nom,
            email: "",
          });
        }

        setLoading(false);
      } catch (err: any) {
        toast({
          title: "Erreur de chargement",
          description: err.message || "Impossible de charger les données du trajet.",
          variant: "destructive",
        });
        setLoading(false);
      }
    };

    loadData();
  }, [tripId, userId, toast]);

  const handleSubmit = async () => {
    if (!user?.id || !tripId || !userId || rating === 0) {
      toast({
        title: "Erreur",
        description: "Données manquantes pour soumettre l'évaluation.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      await createEvaluation({
        trajet_id: tripId,
        de_utilisateur_id: user.id,
        a_utilisateur_id: userId,
        note: rating,
        commentaire: comment,
      });

      setSubmitted(true);
      toast({
        title: "Évaluation soumise",
        description: "Merci pour votre avis !",
      });

      // Rediriger après 2 secondes
      setTimeout(() => {
        navigate("/my-trips");
      }, 2000);
    } catch (err: any) {
      toast({
        title: "Erreur",
        description: err.message || "Impossible de soumettre l'évaluation.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-secondary">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
            <p className="text-muted-foreground">Chargement des données...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!trip || !toReview) {
    return (
      <div className="min-h-screen flex flex-col bg-secondary">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <p className="text-muted-foreground">Trajet ou utilisateur introuvable.</p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen flex flex-col bg-secondary">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center max-w-md px-4">
            <CheckCircle className="w-16 h-16 text-primary mx-auto mb-4" />
            <h1 className="text-2xl font-black text-foreground mb-2">Merci pour votre avis !</h1>
            <p className="text-muted-foreground mb-6">Votre évaluation aide la communauté SafarSalam à voyager en confiance.</p>
            <Button className="rounded-full" onClick={() => navigate("/my-trips")}>Mes trajets</Button>
          </div>
        </div>
      </div>
    );
  }

  const initials = `${toReview.prenom?.[0] || ""}${toReview.nom?.[0] || ""}`.toUpperCase();

  return (
    <div className="min-h-screen flex flex-col bg-secondary">
      <Navbar />
      <div className="flex-1 max-w-xl mx-auto w-full px-4 py-8">
        <div className="bg-card rounded-2xl border border-border p-6">
          <h1 className="text-2xl font-black text-foreground mb-2">Évaluer votre trajet</h1>
          <p className="text-sm text-muted-foreground mb-6">
            {trip.depart} → {trip.destination} • {new Date(trip.date_trajet).toLocaleDateString('fr-FR')} à {trip.heure_depart}
          </p>

          {/* User to review */}
          <div className="flex items-center gap-4 mb-8">
            <Avatar className="w-16 h-16">
              <AvatarFallback className="bg-primary/10 text-primary font-bold text-xl">{initials}</AvatarFallback>
            </Avatar>
            <div>
              <p className="font-bold text-foreground text-lg">{toReview.prenom} {toReview.nom}</p>
              <p className="text-sm text-muted-foreground">Comment s'est passé le trajet ?</p>
            </div>
          </div>

          {/* Star rating */}
          <div className="flex items-center gap-2 justify-center mb-8">
            {[1, 2, 3, 4, 5].map(star => (
              <button
                key={star}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() => setRating(star)}
                className="p-1 transition-transform hover:scale-110"
              >
                <Star
                  className={`w-10 h-10 ${(hoverRating || rating) >= star ? "fill-primary text-primary" : "text-muted-foreground/30"}`}
                />
              </button>
            ))}
          </div>

          {rating > 0 && (
            <p className="text-center text-sm font-semibold text-foreground mb-6">
              {rating === 1 && "Très mauvais"}
              {rating === 2 && "Mauvais"}
              {rating === 3 && "Correct"}
              {rating === 4 && "Bien"}
              {rating === 5 && "Excellent !"}
            </p>
          )}

          {/* Comment */}
          <div className="mb-6">
            <p className="font-semibold text-foreground text-sm mb-2">Laissez un commentaire (optionnel)</p>
            <Textarea
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder="Partagez votre expérience..."
              className="min-h-[100px] rounded-xl"
            />
          </div>

          <Button
            className="w-full rounded-full"
            size="lg"
            disabled={rating === 0 || submitting}
            onClick={handleSubmit}
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Envoi en cours...
              </>
            ) : (
              "Envoyer mon avis"
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ReviewPage;
