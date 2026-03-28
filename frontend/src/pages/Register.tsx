import { useState, useMemo } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChevronRight, X, ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  verifierEmail,
  verifierMotDePasse,
  verifierTelephone,
  finaliserInscription,
} from "@/services/apiInscription";

// --- COMPOSANTS UTILITAIRES ---

const Logo = () => (
  <Link to="/" className="inline-flex items-center gap-2">
    <svg width="40" height="24" viewBox="0 0 40 24" fill="none" className="text-primary">
      <circle cx="10" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" />
      <circle cx="24" cy="12" r="9" stroke="currentColor" strokeWidth="2.5" />
    </svg>
    <span className="text-xl font-bold text-foreground">SafarSalam</span>
  </Link>
);

const StepLayout = ({ children, step, setStep }: { children: React.ReactNode, step: number, setStep: (s: any) => void }) => (
  <div className="min-h-screen bg-background">
    <div className="p-6 flex items-center justify-between">
      {step > 0 ? (
        <button onClick={() => setStep((s: number) => s - 1)} className="text-muted-foreground hover:text-foreground">
          <ArrowLeft className="w-5 h-5" />
        </button>
      ) : <div />}
      <Logo />
      <div className="w-5" />
    </div>
    <div className="flex flex-col items-center justify-center px-4 pt-8 pb-16">
      <div className="w-full max-w-lg">{children}</div>
    </div>
  </div>
);

const ClearableInput = ({
  value,
  onChange,
  onEnter,
  error,
  ...props
}: { value: string; onChange: (v: string) => void; onEnter?: () => void; error?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange">) => (
  <div className="relative">
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && onEnter) onEnter();
      }}
      className={`w-full h-14 px-5 pr-12 rounded-full bg-secondary border-2 transition-colors text-foreground text-base outline-none ${
        error ? "border-red-500" : "border-transparent focus:border-primary"
      }`}
      {...props}
    />
    {value && (
      <button type="button" onClick={() => onChange("")} className="absolute right-4 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
        <X className="w-5 h-5" />
      </button>
    )}
  </div>
);

const OptionRow = ({ label, onClick }: { label: string; onClick: () => void }) => (
  <button onClick={onClick} className="w-full flex items-center justify-between py-5 px-1 border-b border-border text-left hover:bg-secondary/50 transition-colors">
    <span className="text-base font-medium text-foreground">{label}</span>
    <ChevronRight className="w-5 h-5 text-muted-foreground" />
  </button>
);

const PasswordRule = ({ label, isValid }: { label: string; isValid: boolean }) => (
  <div className={`flex items-center gap-2 text-xs font-medium ${isValid ? 'text-green-500' : 'text-muted-foreground'}`}>
    <div className={`w-1.5 h-1.5 rounded-full ${isValid ? 'bg-green-500' : 'bg-muted-foreground'}`} />
    {label}
  </div>
);

// --- COMPOSANT PRINCIPAL ---

const Register = () => {
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    email: "",
    firstName: "",
    lastName: "",
    birthDate: "",
    gender: "",
    password: "",
    phoneCode: "+253",
    phone: "",
    optOutEmail: false,
    optOutPhone: false,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [emailError, setEmailError] = useState("");
  const [birthError, setBirthError] = useState("");
  const [phoneError, setPhoneError] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  const update = (field: string, value: string | boolean) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const validateEmail = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const validateAge = (dateStr: string) => {
    const parts = dateStr.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (!parts) return false;
    const [, day, month, year] = parts;
    const birth = new Date(parseInt(year), parseInt(month) - 1, parseInt(day));
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const m = today.getMonth() - birth.getMonth();
    if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
    return age >= 18;
  };

  const formatBirthDate = (value: string) => {
    const digits = value.replace(/\D/g, "").slice(0, 8);
    if (digits.length <= 2) return digits;
    if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
    return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
  };

  const canContinue = useMemo(() => {
    switch (step) {
      case 1: return validateEmail(form.email);
      case 2: return form.firstName.trim() !== "" && form.lastName.trim() !== "";
      case 3: return form.birthDate.length === 10 && validateAge(form.birthDate);
      case 4: return form.gender !== "";
      case 5: return (
        form.password.length >= 8 &&
        /[a-zA-Z]/.test(form.password) &&
        /\d/.test(form.password) &&
        /[^a-zA-Z0-9]/.test(form.password)
      );
      case 6: return form.phone.startsWith("77") && form.phone.length === 8;
      default: return false;
    }
  }, [step, form]);

  // Handlers
  const handleNextEmail = async () => {
    if (!canContinue) return;
    try {
      const res = await verifierEmail(form.email);
      if (res.erreur) { setEmailError(res.erreur); return; }
      setEmailError(""); setStep(2);
    } catch (err) { setEmailError("Erreur serveur."); }
  };

  const handleNextPassword = async () => {
    if (!canContinue) return;
    setPasswordError("");
    try {
      const res = await verifierMotDePasse(form.password);
      if (res.erreur) { setPasswordError(res.erreur); return; }
      setStep(6);
    } catch (err) { setPasswordError("Erreur serveur."); }
  };

  const handleNextPhone = async () => {
    if (!canContinue || isLoading) return;
    setIsLoading(true);
    setPhoneError("");

    try {
      const resPhone = await verifierTelephone(form.phone);
      if (resPhone.erreur) {
        setPhoneError(resPhone.erreur);
        setIsLoading(false);
        return;
      }

      // On sépare JJ, MM, AAAA pour les remettre dans l'ordre AAAA-MM-JJ
const [day, month, year] = form.birthDate.split("/");
const datePourMySQL = `${year}-${month}-${day}`;

const finalData = {
  email: form.email,
  mot_de_passe: form.password,
  telephone: form.phone,
  prenom: form.firstName,
  nom: form.lastName,
  date_naissance: datePourMySQL, // On envoie le format YYYY-MM-DD
  genre: form.gender,
  opt_out_email: form.optOutEmail,
  opt_out_phone: form.optOutPhone,
};

      const resFinal = await finaliserInscription(finalData);
      if (resFinal.erreur) {
        setPhoneError(resFinal.erreur);
        setIsLoading(false);
        return;
      }

      navigate("/verify-email", { state: { email: form.email } });
    } catch (err) {
      setPhoneError("Erreur serveur, veuillez réessayer.");
      setIsLoading(false);
    }
  };

  const handleGenderSelect = (gender: string) => {
    update("gender", gender);
    setStep(5);
  };

  // Rendu des étapes
  switch (step) {
    case 0:
      return (
        <StepLayout step={step} setStep={setStep}>
          <h1 className="text-3xl md:text-4xl font-extrabold text-foreground text-center mb-10 leading-tight">Comment souhaitez-vous vous inscrire ?</h1>
          <OptionRow label="Continuer avec une adresse email" onClick={() => setStep(1)} />
          <OptionRow label="Continuer avec Facebook" onClick={() => setStep(1)} />
          <p className="text-center text-sm text-muted-foreground mt-8">Déjà membre ? <Link to="/login" className="text-primary font-semibold hover:underline">Connexion</Link></p>
        </StepLayout>
      );

    case 1:
      return (
        <StepLayout step={step} setStep={setStep}>
          <h1 className="text-3xl md:text-4xl font-extrabold text-foreground text-center mb-8">Votre adresse e-mail ?</h1>
          <ClearableInput 
            value={form.email} 
            onChange={(v) => { update("email", v); if(emailError) setEmailError(""); }} 
            onEnter={handleNextEmail}
            error={emailError}
            placeholder="ahmed@example.com" type="email" autoFocus 
          />
          {emailError && <p className="text-sm text-red-500 mt-2 ml-4">{emailError}</p>}
          <div className="flex items-start gap-3 mt-4">
            <Checkbox id="optOutEmail" checked={form.optOutEmail} onCheckedChange={(v) => update("optOutEmail", !!v)} />
            <label htmlFor="optOutEmail" className="text-sm cursor-pointer">Je ne souhaite pas recevoir d'offres commerciales par e-mail.</label>
          </div>
          {canContinue && <div className="flex justify-center mt-8"><Button onClick={handleNextEmail} className="rounded-full px-10" size="lg">Continuer</Button></div>}
        </StepLayout>
      );

    case 2:
      return (
        <StepLayout step={step} setStep={setStep}>
          <h1 className="text-3xl md:text-4xl font-extrabold text-foreground text-center mb-8">Comment vous appelez-vous ?</h1>
          <div className="space-y-3">
            <ClearableInput 
              value={form.firstName} 
              onChange={(v) => update("firstName", v)} 
              onEnter={() => document.getElementById('lastNameInput')?.focus()}
              placeholder="Prénom" autoFocus 
            />
            <ClearableInput 
              id="lastNameInput"
              value={form.lastName} 
              onChange={(v) => update("lastName", v)} 
              onEnter={() => canContinue && setStep(3)}
              placeholder="Nom" 
            />
          </div>
          {canContinue && <div className="flex justify-center mt-8"><Button onClick={() => setStep(3)} className="rounded-full px-10" size="lg">Continuer</Button></div>}
        </StepLayout>
      );

    case 3:
      return (
        <StepLayout step={step} setStep={setStep}>
          <h1 className="text-3xl md:text-4xl font-extrabold text-foreground text-center mb-8">Quelle est votre date de naissance ?</h1>
          <ClearableInput 
            value={form.birthDate} 
            onChange={(v) => {
              const formatted = formatBirthDate(v);
              update("birthDate", formatted);
              if (formatted.length === 10) setBirthError(validateAge(formatted) ? "" : "Vous devez avoir au moins 18 ans.");
              else setBirthError("");
            }} 
            error={birthError}
            onEnter={() => canContinue && setStep(4)}
            placeholder="JJ/MM/AAAA" autoFocus 
          />
          {birthError && <p className="text-sm text-red-600 mt-2 ml-4">{birthError}</p>}
          {canContinue && !birthError && <div className="flex justify-center mt-8"><Button onClick={() => setStep(4)} className="rounded-full px-10" size="lg">Continuer</Button></div>}
        </StepLayout>
      );

    case 4:
      return (
        <StepLayout step={step} setStep={setStep}>
          <h1 className="text-3xl md:text-4xl font-extrabold text-foreground text-center mb-10">Comment préférez-vous qu'on vous appelle ?</h1>
          <OptionRow label="Madame" onClick={() => handleGenderSelect("femme")} />
          <OptionRow label="Monsieur" onClick={() => handleGenderSelect("homme")} />
        </StepLayout>
      );

    case 5:
      return (
        <StepLayout step={step} setStep={setStep}>
          <h1 className="text-3xl md:text-4xl font-extrabold text-foreground text-center mb-8">Choisissez votre mot de passe</h1>
          <div className="relative">
            <ClearableInput
              value={form.password}
              onChange={(v) => { update("password", v); if(passwordError) setPasswordError(""); }}
              onEnter={handleNextPassword}
              placeholder="Mot de passe"
              type={showPassword ? "text" : "password"}
              error={passwordError}
              autoFocus
            />
            <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">
              {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
            </button>
          </div>
          {passwordError && <p className="text-sm text-red-500 mt-2 ml-4">{passwordError}</p>}
          <div className="grid grid-cols-2 gap-2 mt-4 px-2">
            <PasswordRule label="8+ caractères" isValid={form.password.length >= 8} />
            <PasswordRule label="1 lettre" isValid={/[a-zA-Z]/.test(form.password)} />
            <PasswordRule label="1 chiffre" isValid={/\d/.test(form.password)} />
            <PasswordRule label="1 spécial" isValid={/[^a-zA-Z0-9]/.test(form.password)} />
          </div>
          {canContinue && <div className="flex justify-center mt-8"><Button onClick={handleNextPassword} className="rounded-full px-10" size="lg">Continuer</Button></div>}
        </StepLayout>
      );

    case 6:
      return (
        <StepLayout step={step} setStep={setStep}>
          <h1 className="text-3xl md:text-4xl font-extrabold text-foreground text-center mb-8">Vérifiez votre numéro</h1>
          <div className={`flex items-center h-14 rounded-full bg-secondary overflow-hidden transition-colors border-2 ${phoneError ? 'border-red-500' : 'border-transparent'}`}>
            <span className="px-5 border-r text-sm font-medium">Djibouti +253</span>
            <input 
              value={form.phone} 
              onChange={(e) => {
                update("phone", e.target.value.replace(/\D/g, "").slice(0, 8));
                if(phoneError) setPhoneError("");
              }} 
              onKeyDown={(e) => e.key === "Enter" && handleNextPhone()}
              placeholder="77 XX XX XX" autoFocus className="flex-1 px-4 bg-transparent outline-none text-foreground" 
            />
          </div>
          {phoneError && <p className="text-sm text-red-500 mt-2 ml-4 font-medium">{phoneError}</p>}
          <div className="flex items-start gap-3 mt-4">
            <Checkbox id="optOutPhone" checked={form.optOutPhone} onCheckedChange={(v) => update("optOutPhone", !!v)} />
            <label htmlFor="optOutPhone" className="text-sm cursor-pointer">Je ne souhaite pas recevoir d'offres commerciales.</label>
          </div>
          {canContinue && (
            <div className="flex justify-center mt-8">
              <Button 
                onClick={handleNextPhone} 
                className="rounded-full px-10 flex items-center gap-2" 
                size="lg"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Inscription...
                  </>
                ) : (
                  "Continuer"
                )}
              </Button>
            </div>
          )}
        </StepLayout>
      );

    default: return null;
  }
};

export default Register;