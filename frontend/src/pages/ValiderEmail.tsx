import { useEffect, useState, useRef } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { CheckCircle, XCircle, Loader2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { confirmerEmailApi } from "@/services/apiInscription";

const ValiderEmail = () => {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  
  // useRef permet d'empêcher l'exécution en double du useEffect en mode StrictMode
  const hasCalled = useRef(false);

  // On récupère le "token" qui est dans l'URL (?token=...)
  const token = searchParams.get("token");

  useEffect(() => {
    const validerLeCompte = async () => {
      // Si pas de token ou si déjà appelé, on arrête
      if (!token || hasCalled.current) {
        if (!token) setStatus("error");
        return;
      }

      hasCalled.current = true; // Marque comme appelé

      try {
        // On utilise la fonction centralisée de ton service apiInscription.ts
        const data = await confirmerEmailApi(token);
        
        // Succès si le serveur répond OK ou si le compte était déjà vérifié
        if (data.succes || data.dejaVerifie) {
          setStatus("success");
        } else {
          setStatus("error");
        }
      } catch (err) {
        console.error("Erreur lors de l'appel API:", err);
        setStatus("error");
      }
    };

    validerLeCompte();
  }, [token]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-card p-8 rounded-3xl shadow-xl border border-border text-center">
        
        {/* --- ÉTAT : CHARGEMENT --- */}
        {status === "loading" && (
          <div className="space-y-4 py-10">
            <Loader2 className="w-12 h-12 text-primary animate-spin mx-auto" />
            <h2 className="text-xl font-semibold text-foreground">Vérification en cours...</h2>
            <p className="text-muted-foreground text-sm">Nous activons votre compte Safar.</p>
          </div>
        )}

        {/* --- ÉTAT : SUCCÈS --- */}
        {status === "success" && (
          <div className="animate-in zoom-in duration-500">
            <div className="w-20 h-20 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-12 h-12 text-green-500" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-3">Email vérifié !</h1>
            <p className="text-muted-foreground mb-8">
              Félicitations, votre compte est maintenant actif. Vous pouvez vous connecter à votre espace.
            </p>
            <Link to="/login">
              <Button className="w-full rounded-full h-12 flex items-center justify-center gap-2 text-base font-semibold">
                Se connecter <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>
        )}

        {/* --- ÉTAT : ERREUR --- */}
        {status === "error" && (
          <div className="animate-in fade-in duration-500">
            <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <XCircle className="w-12 h-12 text-red-500" />
            </div>
            <h1 className="text-2xl font-bold text-foreground mb-3">Lien invalide</h1>
            <p className="text-muted-foreground mb-8">
              Désolé, ce lien a expiré ou est incorrect. Veuillez vérifier vos emails ou demander un nouveau lien.
            </p>
            <div className="space-y-3">
               <Link to="/register">
                 <Button variant="outline" className="w-full rounded-full h-12">
                   Retour à l'inscription
                 </Button>
               </Link>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default ValiderEmail;