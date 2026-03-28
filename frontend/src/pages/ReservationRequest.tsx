import { useState, useEffect } from "react";
import { useParams, Link, useNavigate, useSearchParams } from "react-router-dom";
import { 
  CheckCircle, Loader2, ArrowLeft, MessageSquare, 
  ShieldCheck, CreditCard, Calendar, MapPin, Phone, Lock
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { getTrajetById } from "@/services/apiTrajet";
import { confirmReservation } from "@/services/apiReservation";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE_URL } from "@/config";

type PaymentMethod = 'd_money' | 'waafi' | null;

// ─── Logos SVG inline ────────────────────────────────────────────────────────

const DMoneyLogo = () => (
  <svg viewBox="0 0 120 50" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
    <rect x="8" y="8" width="54" height="34" rx="4" fill="#F5A623" opacity="0.15"/>
    <rect x="4" y="4" width="54" height="34" rx="4" fill="#F5A623" opacity="0.3"/>
    <rect x="2" y="2" width="54" height="34" rx="4" fill="#1B2A5E"/>
    <rect x="2" y="2" width="54" height="34" rx="4" fill="url(#dmGold)" opacity="0.9"/>
    <line x1="6"  y1="12" x2="22" y2="12" stroke="#1B2A5E" strokeWidth="2.5" strokeLinecap="round" opacity="0.6"/>
    <line x1="4"  y1="18" x2="16" y2="18" stroke="#1B2A5E" strokeWidth="2"   strokeLinecap="round" opacity="0.5"/>
    <line x1="6"  y1="24" x2="14" y2="24" stroke="#1B2A5E" strokeWidth="1.5" strokeLinecap="round" opacity="0.4"/>
    <defs>
      <linearGradient id="dmGold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%"   stopColor="#F5C842"/>
        <stop offset="100%" stopColor="#E8A020"/>
      </linearGradient>
    </defs>
    <text x="62" y="22" fontFamily="'Arial Black', sans-serif" fontWeight="900" fontSize="11" fill="#1B2A5E" letterSpacing="0.5">D-MONEY</text>
    <text x="62" y="33" fontFamily="Arial, sans-serif" fontSize="7" fill="#5A6A8A" letterSpacing="0.3">Digital Mobile Money</text>
  </svg>
);

const WaafiLogo = () => (
  <svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
    <defs>
      <linearGradient id="wfGrad1" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%"   stopColor="#5CC924"/>
        <stop offset="100%" stopColor="#2E8B00"/>
      </linearGradient>
      <linearGradient id="wfGrad2" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%"   stopColor="#7EE63A"/>
        <stop offset="100%" stopColor="#3AAD00"/>
      </linearGradient>
    </defs>
    <path d="M50 90 C50 90 10 60 10 35 C10 20 22 10 35 14 C42 16 47 22 50 27 C53 22 58 16 65 14 C78 10 90 20 90 35 C90 60 50 90 50 90Z" fill="url(#wfGrad1)"/>
    <path d="M50 80 C50 80 18 55 20 35 C21 25 30 18 40 22 C45 24 48 29 50 33 C52 29 55 24 60 22 C70 18 79 25 80 35 C82 55 50 80 50 80Z" fill="url(#wfGrad2)" opacity="0.7"/>
    <circle cx="43" cy="28" r="7" fill="white" opacity="0.95"/>
    <text x="36" y="62" fontFamily="'Arial Black', sans-serif" fontWeight="900" fontSize="22" fill="white" letterSpacing="1">WF</text>
  </svg>
);

// ─── Composant principal ─────────────────────────────────────────────────────

const ReservationRequest = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedSeats = parseInt(searchParams.get("seats") || "1", 10);
  const { user, token } = useAuth();

  const [trip, setTrip]                 = useState<any>(null);
  const [message, setMessage]           = useState("");
  const [submitted, setSubmitted]       = useState(false);
  const [isLoading, setIsLoading]       = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod]       = useState<PaymentMethod>(null);
  const [phone, setPhone]                       = useState("");
  const [paymentError, setPaymentError]         = useState("");
  const [paymentStep, setPaymentStep]           = useState<'method' | 'phone' | 'processing'>('method');

  useEffect(() => {
    const fetchTripData = async () => {
      try {
        setIsLoading(true);
        if (id) {
          const data = await getTrajetById(id);
          setTrip(data);
        }
      } catch (error) {
        console.error("Erreur chargement trajet:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchTripData();
  }, [id]);

  const totalAmount = Number(trip?.prix || 0) * requestedSeats;

  const handleConfirmReservation = () => {
    if (!user) { navigate("/login"); return; }
    setShowPaymentModal(true);
    setPaymentStep('method');
    setPaymentError('');
  };

  const handleSelectMethod = (method: PaymentMethod) => {
    setPaymentMethod(method);
    // Pré-remplissage automatique avec le téléphone du conducteur
    setPhone(trip?.telephone || '');
    setPaymentStep('phone');
    setPaymentError('');
  };

  const handlePay = async () => {
    if (!phone || phone.length < 8) {
      setPaymentError("Numéro invalide (minimum 8 chiffres).");
      return;
    }

    const userData = user;
    setPaymentStep('processing');
    setIsSubmitting(true);
    setPaymentError('');

    let reservationId: string | null = null;

    try {
      // 1. Créer la réservation → récupère l'ID
      const resa = await confirmReservation({
        trajet_id:        id as string,
        passager_id:      userData!.id,
        message_passager: message,
        places_reservees: requestedSeats,
      });

      // ✅ Vérifie que l'ID est bien retourné avant de continuer
      if (!resa?.id) {
        throw new Error("Impossible de créer la réservation. Réessayez.");
      }
      reservationId = resa.id;

      // 2. Initier le paiement escrow
      const res = await fetch(`${API_BASE_URL}/paiements/initier`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          reservation_id: reservationId,
          passager_id:    userData!.id,
          conducteur_id:  trip.conducteur_id,
          montant:        totalAmount,
          methode:        paymentMethod,
          telephone:      phone,
        }),
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.message || "Échec du paiement.");

      setShowPaymentModal(false);
      setSubmitted(true);

    } catch (err: any) {
      console.error("[PAIEMENT] Erreur :", err);
      setPaymentError(err.message || "Erreur lors du paiement. Réessayez.");
      setPaymentStep('phone');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCloseModal = () => {
    if (isSubmitting) return;
    setShowPaymentModal(false);
    setPaymentMethod(null);
    setPhone('');
    setPaymentError('');
    setPaymentStep('method');
  };

  // ─── États de chargement ──────────────────────────────────────────────────

  if (isLoading) return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <Loader2 className="w-8 h-8 animate-spin text-primary" />
    </div>
  );

  // ─── Écran de confirmation après paiement bloqué ──────────────────────────
  if (submitted) return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="max-w-md w-full text-center space-y-6">
        <div className="w-20 h-20 bg-green-50 rounded-full flex items-center justify-center mx-auto text-green-600">
          <CheckCircle className="w-12 h-12" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">Demande envoyée !</h1>

        {/* Explication du flux escrow */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-left space-y-3">
          <p className="text-sm font-bold text-amber-800 flex items-center gap-2">
            <Lock className="w-4 h-4" /> Paiement sécurisé en attente
          </p>
          <p className="text-sm text-amber-700">
            <span className="font-bold">{totalAmount.toLocaleString()} FDJ</span> bloqués
            en sécurité. Le conducteur doit maintenant accepter votre demande.
          </p>
          <div className="border-t border-amber-200 pt-3 space-y-1.5 text-xs text-amber-700">
            <p className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-amber-200 flex items-center justify-center font-bold text-amber-800 shrink-0">1</span>
              Conducteur accepte → fonds libérés au démarrage
            </p>
            <p className="flex items-center gap-2">
              <span className="w-4 h-4 rounded-full bg-amber-200 flex items-center justify-center font-bold text-amber-800 shrink-0">2</span>
              Conducteur refuse → remboursement intégral automatique
            </p>
          </div>
        </div>

        <p className="text-slate-500 text-sm">
          Un email de confirmation a été envoyé avec les détails.
        </p>
        <Button className="w-full h-12 rounded-lg font-bold" onClick={() => navigate("/my-trips")}>
          Suivre ma réservation
        </Button>
      </div>
    </div>
  );

  // ─── Page principale ──────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-50/50">

      {/* HEADER */}
      <header className="h-16 bg-white border-b border-slate-200 sticky top-0 z-50 flex items-center px-6">
        <div className="max-w-6xl mx-auto w-full flex items-center justify-between">
          <Link to="/" className="text-xl font-bold text-primary">SafarSalam</Link>
          <button
            onClick={() => navigate(-1)}
            className="text-sm font-medium text-slate-500 hover:text-slate-900 flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" /> Retour
          </button>
        </div>
      </header>

      {/* MAIN */}
      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="flex flex-col lg:flex-row gap-12 items-start">

          {/* COLONNE GAUCHE */}
          <div className="flex-1 space-y-10">
            <section>
              <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
                Réservation de votre trajet
              </h1>
              <p className="text-slate-500 font-medium italic text-sm">
                Veuillez vérifier les détails du voyage avant de confirmer.
              </p>
            </section>

            <div className="space-y-8">

              {/* Carte trajet */}
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                <div className="flex items-center gap-2 text-primary font-bold mb-6 text-sm uppercase tracking-wide">
                  <Calendar className="w-4 h-4" />
                  {new Date(trip.date_trajet).toLocaleDateString('fr-FR', {
                    weekday: 'long', day: 'numeric', month: 'long'
                  })}
                </div>
                <div className="relative space-y-8 before:absolute before:left-[11px] before:top-2 before:bottom-2 before:w-[1.5px] before:bg-slate-100">
                  <div className="relative pl-9">
                    <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-white border-2 border-primary flex items-center justify-center z-10">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                    </div>
                    <p className="text-sm font-bold text-slate-900">{trip.heure_depart} • {trip.depart}</p>
                  </div>
                  <div className="relative pl-9">
                    <div className="absolute left-0 top-1 w-6 h-6 rounded-full bg-white border-2 border-slate-900 flex items-center justify-center z-10">
                      <MapPin className="w-3 h-3 text-slate-900" />
                    </div>
                    <p className="text-sm font-bold text-slate-900">{trip.destination}</p>
                  </div>
                </div>
              </div>

              {/* Message */}
              <div className="space-y-3">
                <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                  <MessageSquare className="w-4 h-4" /> Ajouter un message pour {trip.prenom}
                </label>
                <Textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Précisez votre point de rendez-vous ou posez une question..."
                  className="min-h-[140px] bg-white border-slate-200 rounded-xl focus:ring-primary shadow-sm"
                />
              </div>

              {/* Politique d'annulation */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-3">
                <p className="text-sm font-bold text-slate-700">Politique d'annulation</p>
                <div className="space-y-2 text-sm text-slate-600">
                  <div className="flex justify-between">
                    <span>Plus de 2h avant le départ</span>
                    <span className="font-bold text-green-600">100% remboursé</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Moins de 2h avant le départ</span>
                    <span className="font-bold text-amber-600">50% remboursé</span>
                  </div>
                  <div className="flex justify-between">
                    <span>À l'heure du départ ou après</span>
                    <span className="font-bold text-red-500">Non remboursé</span>
                  </div>
                </div>
              </div>

            </div>
          </div>
          {/* FIN COLONNE GAUCHE */}

          {/* COLONNE DROITE */}
          <aside className="w-full lg:w-[380px] lg:sticky lg:top-28">
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">

              <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                <h2 className="font-bold text-slate-800">Détails du prix</h2>
              </div>

              <div className="p-6 space-y-4">
                <div className="flex justify-between items-center text-slate-600">
                  <span className="text-sm">{requestedSeats} place(s) × {trip.prix} FDJ</span>
                  <span className="font-medium">{totalAmount.toLocaleString()} FDJ</span>
                </div>
                <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                  <span className="text-lg font-bold text-slate-900">Total</span>
                  <span className="text-2xl font-black text-primary">{totalAmount.toLocaleString()} FDJ</span>
                </div>
              </div>

              <div className="px-6 pb-6 space-y-4">
                <div className="bg-blue-50/50 rounded-xl p-4 space-y-3 border border-blue-100/50">
                  <div className="flex gap-3 text-xs text-blue-700 font-medium">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>Paiement sécurisé — fonds bloqués jusqu'au départ.</span>
                  </div>
                  <div className="flex gap-3 text-xs text-blue-700 font-medium">
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>Remboursement intégral si le conducteur refuse.</span>
                  </div>
                  <div className="flex gap-3 text-xs text-blue-700 font-medium">
                    <CreditCard className="w-4 h-4 shrink-0" />
                    <span>Paiement via D-Money ou Waafi.</span>
                  </div>
                </div>

                <Button
                  className="w-full h-14 rounded-xl text-base font-bold shadow-lg transition-transform active:scale-95"
                  disabled={isSubmitting}
                  onClick={handleConfirmReservation}
                >
                  {isSubmitting
                    ? <Loader2 className="w-5 h-5 animate-spin" />
                    : "Réserver et payer"
                  }
                </Button>

                <p className="text-[11px] text-center text-slate-400 font-medium italic">
                  En cliquant, vous acceptez la politique d'annulation.
                </p>
              </div>

            </div>
          </aside>
          {/* FIN COLONNE DROITE */}

        </div>
      </main>

      {/* ─── MODAL PAIEMENT ──────────────────────────────────────────────────── */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black/60 flex items-end sm:items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">

            {/* Header modal */}
            <div className="p-6 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Paiement sécurisé</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Fonds bloqués jusqu'au début du trajet
                  </p>
                </div>
                <button
                  onClick={handleCloseModal}
                  className="text-slate-400 hover:text-slate-700 text-xl font-bold w-8 h-8 flex items-center justify-center rounded-full hover:bg-slate-100"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Body modal */}
            <div className="p-6 space-y-6">

              {/* ÉTAPE 1 : Choix méthode */}
              {paymentStep === 'method' && (
                <div className="space-y-4">
                  <p className="text-sm font-bold text-slate-700">
                    Choisissez votre méthode de paiement
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => handleSelectMethod('d_money')}
                      className="h-24 rounded-xl border-2 border-slate-200 bg-white flex flex-col items-center justify-center gap-2 transition-all hover:scale-105 hover:border-yellow-400 hover:shadow-md hover:shadow-yellow-100 active:scale-95"
                    >
                      <div className="w-28 h-10">
                        <DMoneyLogo />
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">Djibouti Telecom</span>
                    </button>

                    <button
                      onClick={() => handleSelectMethod('waafi')}
                      className="h-24 rounded-xl border-2 border-slate-200 bg-white flex flex-col items-center justify-center gap-2 transition-all hover:scale-105 hover:border-green-400 hover:shadow-md hover:shadow-green-100 active:scale-95"
                    >
                      <div className="w-10 h-10">
                        <WaafiLogo />
                      </div>
                      <span className="text-[10px] text-slate-400 font-medium">Somtel</span>
                    </button>
                  </div>
                </div>
              )}

              {/* ÉTAPE 2 : Saisie numéro */}
              {paymentStep === 'phone' && (
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <div className={`px-3 py-1.5 rounded-full flex items-center gap-2 ${
                      paymentMethod === 'd_money'
                        ? 'bg-yellow-50 border border-yellow-200'
                        : 'bg-green-50 border border-green-200'
                    }`}>
                      <div className={paymentMethod === 'd_money' ? 'w-10 h-4' : 'w-4 h-4'}>
                        {paymentMethod === 'd_money' ? <DMoneyLogo /> : <WaafiLogo />}
                      </div>
                      <span className={`text-xs font-bold ${
                        paymentMethod === 'd_money' ? 'text-yellow-800' : 'text-green-800'
                      }`}>
                        {paymentMethod === 'd_money' ? 'D-Money' : 'Waafi'}
                      </span>
                    </div>
                    <button
                      onClick={() => setPaymentStep('method')}
                      className="text-xs text-slate-400 hover:text-slate-700 underline"
                    >
                      Changer
                    </button>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
                      <Phone className="w-4 h-4" />
                      Numéro {paymentMethod === 'd_money' ? 'D-Money' : 'Waafi'} du conducteur
                    </label>
                    <div className="relative">
                      <input
                        type="tel"
                        value={phone}
                        onChange={e => setPhone(e.target.value.replace(/\D/g, ''))}
                        placeholder="77XXXXXX"
                        maxLength={10}
                        className="w-full h-12 px-4 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                      />
                      {trip?.telephone && (
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] text-green-600 font-bold bg-green-50 px-2 py-0.5 rounded-full">
                          Auto
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      Numéro pré-rempli depuis le profil du conducteur. Modifiable si nécessaire.
                    </p>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-4 flex justify-between items-center">
                    <span className="text-sm text-slate-600">Total à payer</span>
                    <span className="text-xl font-black text-primary">
                      {totalAmount.toLocaleString()} FDJ
                    </span>
                  </div>

                  {paymentError && (
                    <p className="text-sm text-red-500 font-medium bg-red-50 rounded-lg px-3 py-2">
                      {paymentError}
                    </p>
                  )}

                  <div className="flex gap-3">
                    <button
                      onClick={() => setPaymentStep('method')}
                      className="flex-1 h-12 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Retour
                    </button>
                    <Button
                      className="flex-1 h-12 rounded-xl font-bold"
                      onClick={handlePay}
                      disabled={isSubmitting}
                    >
                      Payer maintenant
                    </Button>
                  </div>
                </div>
              )}

              {/* ÉTAPE 3 : Processing */}
              {paymentStep === 'processing' && (
                <div className="py-8 flex flex-col items-center gap-4">
                  <Loader2 className="w-12 h-12 animate-spin text-primary" />
                  <div className="text-center space-y-1">
                    <p className="font-bold text-slate-900">Traitement en cours...</p>
                    <p className="text-sm text-slate-500">
                      Vérification du paiement {paymentMethod === 'd_money' ? 'D-Money' : 'Waafi'}
                    </p>
                  </div>
                </div>
              )}

            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default ReservationRequest;