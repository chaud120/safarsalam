// Mock data for MeqehSafar

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  avatar: string;
  rating: number;
  tripsCount: number;
  verified: boolean;
  superDriver: boolean;
  joinedDate: string;
}

export interface Trip {
  id: string;
  driver: User;
  departure: string;
  destination: string;
  date: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  price: number;
  seats: number;
  availableSeats: number;
  status: "active" | "completed" | "cancelled" | "full";
  description?: string;
  stops?: string[];
  preferences: {
    smoking: boolean;
    pets: boolean;
    music: boolean;
    maxBackSeat: number;
  };
}

export interface Reservation {
  id: string;
  trip: Trip;
  passenger: User;
  seats: number;
  status: "pending" | "accepted" | "refused" | "cancelled";
  createdAt: string;
}

export interface Notification {
  id: string;
  type: "reservation" | "trip" | "system" | "message";
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  link?: string;
}

export const currentUser: User = {
  id: "u1",
  name: "Ahmed Hassan",
  email: "ahmed@example.com",
  phone: "+253 77 12 34 56",
  avatar: "",
  rating: 4.8,
  tripsCount: 23,
  verified: true,
  superDriver: true,
  joinedDate: "2024-03-15",
};

export const mockUsers: User[] = [
  currentUser,
  { id: "u2", name: "Fatouma Ali", email: "fatouma@example.com", phone: "+253 77 22 33 44", avatar: "", rating: 4.5, tripsCount: 12, verified: true, superDriver: false, joinedDate: "2024-06-01" },
  { id: "u3", name: "Mohamed Moussa", email: "mohamed@example.com", phone: "+253 77 55 66 77", avatar: "", rating: 4.9, tripsCount: 45, verified: true, superDriver: true, joinedDate: "2023-11-20" },
  { id: "u4", name: "Amina Youssouf", email: "amina@example.com", phone: "+253 77 88 99 00", avatar: "", rating: 4.2, tripsCount: 8, verified: false, superDriver: false, joinedDate: "2025-01-10" },
  { id: "u5", name: "Ibrahim Daher", email: "ibrahim@example.com", phone: "+253 77 11 22 33", avatar: "", rating: 4.7, tripsCount: 31, verified: true, superDriver: true, joinedDate: "2024-01-05" },
];

export const djiboutiCities = [
  "Djibouti-ville", "Tadjourah", "Obock", "Dikhil", "Ali Sabieh", "Arta",
  "Lac Assal", "Lac Abbé", "Îles Moucha", "Forêt du Day", "Loyada",
];

export const mockTrips: Trip[] = [
  {
    id: "t1", driver: mockUsers[2], departure: "Djibouti-ville", destination: "Tadjourah",
    date: "2026-02-27", departureTime: "06:00", arrivalTime: "09:30", duration: "3h30",
    price: 2000, seats: 4, availableSeats: 2, status: "active",
    description: "Départ du centre-ville, arrêt possible à Arta. Climatisation disponible.",
    stops: ["Arta"], preferences: { smoking: false, pets: false, music: true, maxBackSeat: 2 },
  },
  {
    id: "t2", driver: mockUsers[4], departure: "Djibouti-ville", destination: "Dikhil",
    date: "2026-02-27", departureTime: "07:00", arrivalTime: "09:00", duration: "2h00",
    price: 1000, seats: 3, availableSeats: 1, status: "active",
    description: "Trajet direct vers Dikhil. Véhicule confortable.",
    preferences: { smoking: false, pets: true, music: true, maxBackSeat: 2 },
  },
  {
    id: "t3", driver: mockUsers[1], departure: "Djibouti-ville", destination: "Obock",
    date: "2026-02-27", departureTime: "05:30", arrivalTime: "10:00", duration: "4h30",
    price: 2500, seats: 4, availableSeats: 3, status: "active",
    description: "Trajet via Tadjourah avec traversée. Bagage limité.",
    stops: ["Tadjourah"], preferences: { smoking: false, pets: false, music: false, maxBackSeat: 2 },
  },
  {
    id: "t4", driver: mockUsers[2], departure: "Djibouti-ville", destination: "Lac Assal",
    date: "2026-02-28", departureTime: "06:00", arrivalTime: "08:30", duration: "2h30",
    price: 1500, seats: 4, availableSeats: 4, status: "active",
    description: "Excursion au Lac Assal. 4x4 recommandé. Prévoir eau et protection solaire.",
    preferences: { smoking: false, pets: false, music: true, maxBackSeat: 3 },
  },
  {
    id: "t5", driver: mockUsers[4], departure: "Djibouti-ville", destination: "Ali Sabieh",
    date: "2026-02-28", departureTime: "08:00", arrivalTime: "10:00", duration: "2h00",
    price: 1200, seats: 3, availableSeats: 0, status: "full",
    description: "Trajet matinal vers Ali Sabieh.",
    preferences: { smoking: true, pets: false, music: true, maxBackSeat: 2 },
  },
  {
    id: "t6", driver: mockUsers[0], departure: "Tadjourah", destination: "Obock",
    date: "2026-03-01", departureTime: "14:00", arrivalTime: "16:30", duration: "2h30",
    price: 1500, seats: 4, availableSeats: 3, status: "active",
    description: "Trajet côtier Tadjourah-Obock avec belles vues.",
    preferences: { smoking: false, pets: true, music: true, maxBackSeat: 2 },
  },
];

export const mockReservations: Reservation[] = [
  { id: "r1", trip: mockTrips[0], passenger: mockUsers[3], seats: 1, status: "pending", createdAt: "2026-02-26T10:00:00" },
  { id: "r2", trip: mockTrips[0], passenger: mockUsers[1], seats: 1, status: "accepted", createdAt: "2026-02-26T08:00:00" },
  { id: "r3", trip: mockTrips[2], passenger: mockUsers[0], seats: 2, status: "accepted", createdAt: "2026-02-25T14:00:00" },
  { id: "r4", trip: mockTrips[1], passenger: mockUsers[3], seats: 1, status: "refused", createdAt: "2026-02-25T12:00:00" },
  { id: "r5", trip: mockTrips[4], passenger: mockUsers[0], seats: 1, status: "accepted", createdAt: "2026-02-26T09:00:00" },
];

export const mockNotifications: Notification[] = [
  { id: "n1", type: "reservation", title: "Nouvelle réservation", message: "Amina Youssouf souhaite réserver 1 place pour Djibouti → Tadjourah", read: false, createdAt: "2026-02-26T10:00:00", link: "/my-trips" },
  { id: "n2", type: "trip", title: "Trajet confirmé", message: "Votre réservation pour Djibouti → Obock a été acceptée", read: false, createdAt: "2026-02-25T14:30:00", link: "/trip/t3" },
  { id: "n3", type: "system", title: "Bienvenue sur SafarSalam !", message: "Complétez votre profil pour augmenter la confiance des autres membres", read: true, createdAt: "2026-02-20T08:00:00", link: "/profile" },
  { id: "n4", type: "message", title: "Nouveau message", message: "Mohamed Moussa vous a envoyé un message concernant le trajet du 27/02", read: false, createdAt: "2026-02-26T11:00:00" },
  { id: "n5", type: "reservation", title: "Réservation refusée", message: "Votre demande pour Djibouti → Dikhil a été refusée par le conducteur", read: true, createdAt: "2026-02-25T13:00:00" },
];

export interface Review {
  id: string;
  tripId: string;
  fromUser: User;
  toUser: User;
  rating: number;
  comment: string;
  type: "passenger_to_driver" | "driver_to_passenger";
  createdAt: string;
}

export interface Report {
  id: string;
  tripId: string;
  fromUser: User;
  toUser?: User;
  type: "trip" | "driver" | "passenger";
  reason: string;
  description: string;
  status: "pending" | "reviewed" | "resolved";
  createdAt: string;
}

export const mockReviews: Review[] = [
  { id: "rev1", tripId: "t1", fromUser: mockUsers[1], toUser: mockUsers[2], rating: 5, comment: "Excellent conducteur, ponctuel et très agréable. Véhicule propre et confortable.", type: "passenger_to_driver", createdAt: "2026-02-20T18:00:00" },
  { id: "rev2", tripId: "t1", fromUser: mockUsers[2], toUser: mockUsers[1], rating: 4, comment: "Passagère sympa et à l'heure. Bonne communication.", type: "driver_to_passenger", createdAt: "2026-02-20T18:30:00" },
  { id: "rev3", tripId: "t2", fromUser: mockUsers[3], toUser: mockUsers[4], rating: 5, comment: "Super trajet, conducteur expérimenté. Je recommande vivement !", type: "passenger_to_driver", createdAt: "2026-02-18T12:00:00" },
  { id: "rev4", tripId: "t2", fromUser: mockUsers[4], toUser: mockUsers[3], rating: 3, comment: "Passagère correcte mais un peu en retard au point de rendez-vous.", type: "driver_to_passenger", createdAt: "2026-02-18T12:30:00" },
  { id: "rev5", tripId: "t3", fromUser: mockUsers[0], toUser: mockUsers[1], rating: 4, comment: "Bonne conductrice, route un peu longue mais trajet agréable.", type: "passenger_to_driver", createdAt: "2026-02-15T16:00:00" },
  { id: "rev6", tripId: "t3", fromUser: mockUsers[1], toUser: mockUsers[0], rating: 5, comment: "Passager très respectueux et ponctuel. Un plaisir de voyager ensemble.", type: "driver_to_passenger", createdAt: "2026-02-15T16:30:00" },
  { id: "rev7", tripId: "t4", fromUser: mockUsers[3], toUser: mockUsers[2], rating: 5, comment: "Mohamed est un conducteur exceptionnel. Très professionnel.", type: "passenger_to_driver", createdAt: "2026-02-10T10:00:00" },
  { id: "rev8", tripId: "t5", fromUser: mockUsers[0], toUser: mockUsers[4], rating: 4, comment: "Bon conducteur, véhicule en bon état. Trajet sans problème.", type: "passenger_to_driver", createdAt: "2026-02-08T11:00:00" },
];

export const mockReports: Report[] = [
  { id: "rep1", tripId: "t1", fromUser: mockUsers[3], type: "trip", reason: "Retard important", description: "Le conducteur est arrivé avec 45 minutes de retard sans prévenir.", status: "pending", createdAt: "2026-02-22T10:00:00" },
  { id: "rep2", tripId: "t2", fromUser: mockUsers[4], toUser: mockUsers[3], type: "passenger", reason: "Comportement inapproprié", description: "La passagère a fumé dans le véhicule malgré l'interdiction.", status: "reviewed", createdAt: "2026-02-19T14:00:00" },
  { id: "rep3", tripId: "t3", fromUser: mockUsers[0], toUser: mockUsers[1], type: "driver", reason: "Conduite dangereuse", description: "La conductrice roulait trop vite sur des routes non goudronnées.", status: "resolved", createdAt: "2026-02-16T09:00:00" },
];

export const userStats = {
  passenger: { totalTrips: 15, totalSpent: 22500, savedCO2: "12 kg", favoriteRoute: "Djibouti → Tadjourah" },
  driver: { totalTrips: 8, totalEarned: 18000, passengers: 24, avgRating: 4.8 },
};
