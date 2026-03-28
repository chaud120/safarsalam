import { Link, useLocation } from "react-router-dom";
import { MailCheck, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { renvoyerEmailConfirmationApi } from "@/services/apiInscription";

const VerifyEmail = () => {
  const location = useLocation();
  const email = location.state?.email;
  const [isResending, setIsResending] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const handleResend = async () => {
    if (!email) return;
    
    setIsResending(true);
    setMessage(null);

    try {
      const data = await renvoyerEmailConfirmationApi(email);
      
      if (data.succes) {
        setMessage({ type: "success", text: "Un nouveau lien a été envoyé avec succès !" });
      } else {
        setMessage({ type: "error", text: data.erreur || "Impossible de renvoyer l'email." });
      }
    } catch (error) {
      setMessage({ type: "error", text: "Erreur réseau. Veuillez réessayer." });
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-secondary flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="bg-card rounded-3xl shadow-xl p-10 text-center border border-border">
          <div className="bg-primary/10 w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6">
            <MailCheck className="w-12 h-12 text-primary" />
          </div>
          
          <h1 className="text-2xl font-bold text-foreground mb-3">Vérifiez votre email</h1>
          
          <p className="text-muted-foreground mb-8">
            Nous avons envoyé un lien de vérification à : <br />
            <span className="text-foreground font-semibold">{email || "votre adresse email"}</span>. <br />
            Cliquez sur le lien pour activer votre compte.
          </p>

          {/* Affichage des messages de feedback */}
          {message && (
            <div className={`mb-6 p-4 rounded-xl flex items-center gap-3 text-sm font-medium animate-in fade-in zoom-in duration-300 ${
              message.type === "success" ? "bg-green-500/10 text-green-600" : "bg-red-500/10 text-red-600"
            }`}>
              {message.type === "success" ? <CheckCircle2 className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
              {message.text}
            </div>
          )}

          <div className="space-y-4">
            <Button 
              variant="outline" 
              className="w-full rounded-full h-12 flex items-center justify-center gap-2" 
              onClick={handleResend}
              disabled={isResending || !email}
            >
              {isResending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Envoi en cours...
                </>
              ) : (
                "Renvoyer l'email"
              )}
            </Button>
            
            <Link to="/login" className="block">
              <Button className="w-full rounded-full h-12">
                Aller à la connexion
              </Button>
            </Link>
          </div>
          
          <p className="mt-8 text-xs text-muted-foreground">
            Vous ne trouvez pas l'email ? Pensez à vérifier vos courriers indésirables (spams).
          </p>
        </div>
      </div>
    </div>
  );
};

export default VerifyEmail;