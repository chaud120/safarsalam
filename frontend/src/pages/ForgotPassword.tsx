import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, ArrowLeft, CheckCircle, Loader2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { forgotPasswordApi } from "@/services/authService"; // Import ici

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const data = await forgotPasswordApi(email);
      if (data.succes) {
        setSent(true);
      } else {
        setError(data.erreur || "Une erreur est survenue.");
      }
    } catch (err) {
      setError("Impossible de contacter le serveur.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-secondary flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="bg-card rounded-2xl shadow-lg p-8">
          {!sent ? (
            <>
              <Link to="/login" className="inline-flex items-center gap-1 text-sm text-primary hover:underline mb-4">
                <ArrowLeft className="w-4 h-4" /> Retour
              </Link>
              <h1 className="text-2xl font-bold text-foreground mb-2">Mot de passe oublié</h1>
              <p className="text-sm text-muted-foreground mb-6">Entrez votre email pour recevoir un lien de réinitialisation.</p>

              {error && (
                <div className="mb-4 p-3 bg-red-500/10 text-red-600 rounded-lg flex items-center gap-2 text-sm">
                  <AlertCircle className="w-4 h-4" /> {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email">Adresse email</Label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input 
                      id="email" 
                      type="email" 
                      placeholder="ahmed@example.com" 
                      value={email} 
                      onChange={(e) => setEmail(e.target.value)} 
                      className="pl-10" 
                      required 
                      disabled={isLoading}
                    />
                  </div>
                </div>
                <Button type="submit" className="w-full rounded-full" size="lg" disabled={isLoading}>
                  {isLoading ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  {isLoading ? "Envoi..." : "Envoyer le lien"}
                </Button>
              </form>
            </>
          ) : (
            <div className="text-center py-8">
              <CheckCircle className="w-16 h-16 text-primary mx-auto mb-4" />
              <h2 className="text-xl font-bold text-foreground mb-2">Email envoyé !</h2>
              <p className="text-sm text-muted-foreground mb-6">Vérifiez votre boîte mail pour réinitialiser votre mot de passe.</p>
              <Link to="/login"><Button variant="outline" className="rounded-full">Retour à la connexion</Button></Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;