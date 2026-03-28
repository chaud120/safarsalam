import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedAdminRoute from "@/components/ProtectedAdminRoute";

// Pages de base
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";

// Authentification
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import VerifyEmail from "./pages/VerifyEmail";
import ValiderEmail from "./pages/ValiderEmail";

// Recherche et Trajets
import SearchResults from "./pages/SearchResults";
import SearchResultsMap from "./pages/SearchResultsMap";
import TripDetails from "./pages/TripDetails";
import PublishTrip from "./pages/PublishTrip";
import MyTrips from "./pages/MyTrips";
import TripLive from "./pages/TripLive";

// Utilisateur et Profil
import Profile from "./pages/Profile";
import DriverProfile from "./pages/DriverProfile";
import Notifications from "./pages/Notifications";

// Réservations et Interactions
import ReservationRequest from "./pages/ReservationRequest";
import DriverReservations from "./pages/DriverReservations";
import ReportPage from "./pages/ReportPage";
import ReviewPage from "./pages/ReviewPage";

// --- SYSTÈME DE MESSAGERIE (TEMPS RÉEL) ---
import ChatPage from "./pages/ChatPage";
import MessagesList from "./pages/MessagesList";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminTrips from "./pages/admin/AdminTrips";
import AdminReviews from "./pages/admin/AdminReviews";
import AdminReports from "./pages/admin/AdminReports";
import AdminSettings from "./pages/admin/AdminSettings";
const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
          {/* Accueil et Auth */}
          <Route path="/" element={<Index />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/verify-email" element={<VerifyEmail />} />
          <Route path="/valider-email" element={<ValiderEmail />} />

          {/* Recherche et Détails */}
          <Route path="/search" element={<SearchResults />} />
          <Route path="/search/map" element={<SearchResultsMap />} />
          <Route path="/trip/:id" element={<TripDetails />} />
          <Route path="/publish" element={<PublishTrip />} />
          
          {/* Gestion des trajets et Live */}
          <Route path="/my-trips" element={<MyTrips />} />
          <Route path="/trip-live/:tripId" element={<TripLive />} />

          {/* Profils */}
          <Route path="/profile" element={<Profile />} />
          <Route path="/driver/:id" element={<DriverProfile />} />
          
          {/* Notifications et Réservations */}
          <Route path="/notifications" element={<Notifications />} />
          <Route path="/reservations" element={<DriverReservations />} />
          <Route path="/reservation/:id" element={<ReservationRequest />} />
          
          {/* Messagerie */}
          <Route path="/mes-messages" element={<MessagesList />} />
          <Route path="/chat" element={<ChatPage />} />
          
          {/* Signalements et Avis */}
          <Route path="/report/:type/:id" element={<ReportPage />} />
          <Route path="/review/:tripId/:userId" element={<ReviewPage />} />

          {/* Admin Routes - Protected */}
          <Route path="/admin" element={<ProtectedAdminRoute><AdminDashboard /></ProtectedAdminRoute>} />
          <Route path="/admin/dashboard" element={<ProtectedAdminRoute><AdminDashboard /></ProtectedAdminRoute>} />
          <Route path="/admin/users" element={<ProtectedAdminRoute><AdminUsers /></ProtectedAdminRoute>} />
          <Route path="/admin/trips" element={<ProtectedAdminRoute><AdminTrips /></ProtectedAdminRoute>} />
          <Route path="/admin/reviews" element={<ProtectedAdminRoute><AdminReviews /></ProtectedAdminRoute>} />
          <Route path="/admin/reports" element={<ProtectedAdminRoute><AdminReports /></ProtectedAdminRoute>} />
          <Route path="/admin/settings" element={<ProtectedAdminRoute><AdminSettings /></ProtectedAdminRoute>} />
          
          {/* 404 - Toujours en dernier */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </AuthProvider>
</QueryClientProvider>
);

export default App;