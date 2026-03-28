import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom"; // Pour lire l'URL
import { Lock, CheckCircle, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPasswordApi } from "@/services/authService";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token"); // Récupère le token dans l'URL

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      return setError("Les mots de passe ne correspondent pas.");
    }
    if (!token) {
      return setError("Le lien est invalide (token manquant).");
    }

    setIsLoading(true);
    setError("");

    try {
      const data = await resetPasswordApi(token, password);
      if (data.succes) {
        setDone(true);
      } else {
        setError(data.erreur || "Lien expiré ou invalide.");
      }
    } catch (err) {
      setError("Erreur lors de la communication avec le serveur.");
    } finally {
      setIsLoading(false);
    }
  };

  if (done) {
    return (
      <div className="min-h-screen bg-secondary flex items-center justify-center px-4">
        <div className="w-full max-w-md bg-card rounded-2xl shadow-lg p-8 text-center">
          <CheckCircle className="w-16 h-16 text-primary mx-auto mb-4" />
          <h2 className="text-xl font-bold text-foreground mb-2">Mot de passe réinitialisé</h2>
          <p className="text-sm text-muted-foreground mb-6">Votre mot de passe a été mis à jour avec succès.</p>
          <Link to="/login"><Button className="rounded-full">Se connecter maintenant</Button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-card rounded-2xl shadow-lg p-8">
        <h1 className="text-2xl font-bold text-foreground mb-6">Nouveau mot de passe</h1>
        
        {error && (
          <div className="mb-4 p-3 bg-red-500/10 text-red-600 rounded-lg flex items-center gap-2 text-sm">
            <AlertCircle className="w-4 h-4" /> {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label>Nouveau mot de passe</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                type="password" 
                placeholder="••••••••" 
                value={password} 
                onChange={(e) => setPassword(e.target.value)} 
                className="pl-10" 
                required 
                disabled={isLoading}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Confirmer le mot de passe</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                type="password" 
                placeholder="••••••••" 
                value={confirm} 
                onChange={(e) => setConfirm(e.target.value)} 
                className="pl-10" 
                required 
                disabled={isLoading}
              />
            </div>
          </div>
          <Button type="submit" className="w-full rounded-full" size="lg" disabled={isLoading}>
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            {isLoading ? "Réinitialisation..." : "Réinitialiser le mot de passe"}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default ResetPassword;