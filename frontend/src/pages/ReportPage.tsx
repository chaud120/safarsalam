import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { AlertTriangle, CheckCircle, ChevronLeft, Loader2 } from "lucide-react";
import Navbar from "@/components/Navbar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { envoyerSignalement } from "@/services/apiReport";
import { useAuth } from "@/contexts/AuthContext";

// Raisons adaptées pour SafarSalam (Prévention + Réalité locale)
const reportReasons: Record<string, string[]> = {
  trip: [
    "Annonce suspecte ou frauduleuse",
    "Prix incorrect (ex: demande un supplément)",
    "Demande de paiement hors application (D-Money/Waafi)",
    "Informations mensongères (véhicule, trajet)",
    "Contenu inapproprié ou offensant",
    "Autre"
  ],
  driver: [
    "Comportement inapproprié lors du contact",
    "Profil qui semble faux (usurpation)",
    "Harcèlement par message/téléphone",
    "Autre"
  ],
  passenger: [
    "Demandes inappropriées",
    "Profil suspect",
    "Autre"
  ],
};

const ReportPage = () => {
  const { type, id } = useParams<{ type: string; id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  
  // États du formulaire
  const [selectedReason, setSelectedReason] = useState("");
  const [description, setDescription] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Configuration dynamique des titres
  const reasons = reportReasons[type || "trip"] || reportReasons.trip;
  const titles: Record<string, string> = {
    trip: "Signaler cette annonce",
    driver: "Signaler ce conducteur",
    passenger: "Signaler ce passager",
  };

  // Fonction de soumission
  const handleSendReport = async () => {
    setIsSubmitting(true);
    try {
      if (!user?.id) {
        alert("Vous devez être connecté pour envoyer un signalement.");
        return;
      }

      await envoyerSignalement({
        trajet_id: type === 'trip' ? id : undefined,
        de_utilisateur_id: user.id,
        a_utilisateur_id: type !== 'trip' ? id : undefined,
        type: type === 'trip' ? 'trajet' : (type as 'conducteur' | 'passager'),
        raison: selectedReason,
        description: description
      });

      setSubmitted(true);
    } catch (error) {
      console.error("Erreur lors du signalement:", error);
      alert("Une erreur est survenue lors de l'envoi. Veuillez réessayer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Vue de succès après soumission
  if (submitted) {
    return (
      <div className="min-h-screen flex flex-col bg-secondary">
        <Navbar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center max-w-md px-4">
            <CheckCircle className="w-16 h-16 text-primary mx-auto mb-4" />
            <h1 className="text-2xl font-black text-foreground mb-2">Signalement envoyé</h1>
            <p className="text-muted-foreground mb-6">
              Merci de contribuer à la sécurité de SafarSalam. Notre équipe va examiner ce signalement rapidement.
            </p>
            <Button className="rounded-full px-8" onClick={() => navigate(-1)}>
              Retourner
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-secondary">
      <Navbar />
      
      <div className="flex-1 max-w-xl mx-auto w-full px-4 py-8">
        <Button 
          variant="ghost" 
          size="sm"
          onClick={() => navigate(-1)} 
          className="mb-6 text-muted-foreground hover:text-primary p-0"
        >
          <ChevronLeft className="w-4 h-4 mr-1" />
          Retour
        </Button>

        <div className="bg-card rounded-2xl border border-border p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-destructive/10 p-2 rounded-xl">
              <AlertTriangle className="w-6 h-6 text-destructive" />
            </div>
            <h1 className="text-2xl font-black text-foreground">{titles[type || "trip"]}</h1>
          </div>

          <p className="text-sm text-muted-foreground mb-6">
            Votre signalement est anonyme. Aidez-nous à comprendre ce qui ne va pas.
          </p>

          <div className="space-y-3 mb-6">
            <p className="font-bold text-foreground text-sm">Quelle est la raison ?</p>
            <div className="grid gap-2">
              {reasons.map(reason => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setSelectedReason(reason)}
                  className={`flex items-center gap-3 w-full text-left p-4 rounded-xl border transition-all ${
                    selectedReason === reason 
                      ? "border-primary bg-primary/5 ring-1 ring-primary" 
                      : "border-border hover:bg-secondary bg-background"
                  }`}
                >
                  <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                    selectedReason === reason ? "border-primary" : "border-muted-foreground/30"
                  }`}>
                    {selectedReason === reason && <div className="w-2.5 h-2.5 rounded-full bg-primary" />}
                  </div>
                  <span className={`text-sm font-medium ${selectedReason === reason ? "text-primary" : "text-foreground"}`}>
                    {reason}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <p className="font-bold text-foreground text-sm mb-2">Précisions (obligatoire)</p>
            <Textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="Décrivez précisément la situation..."
              className="min-h-[120px] rounded-xl bg-background resize-none focus-visible:ring-primary"
            />
          </div>

          <div className="space-y-3">
            <Button
              className="w-full rounded-full h-12 text-base font-bold"
              size="lg"
              disabled={!selectedReason || description.length < 10 || isSubmitting}
              onClick={handleSendReport}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Envoi en cours...
                </>
              ) : (
                "Envoyer le signalement"
              )}
            </Button>
            <p className="text-[11px] text-center text-muted-foreground">
              En signalant, vous certifiez que ces informations sont exactes.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportPage;