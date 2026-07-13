// Informations de l'entreprise (centralisées)
export const BUSINESS = {
  name: "RG Luxury Car Wash",
  tagline: "Nettoyage automobile haut de gamme à Narbonne",
  address: "Rue des Cistes, 11100 Narbonne",
  phone: "07 56 97 10 33",
  phoneHref: "tel:+33756971033",
  email: "contact@rgluxurycarwash.fr",
  googleReviewUrl: "https://g.page/r/CUXsCiy1F2FxEAE/review",
  hoursLabel: [
    { days: "Lundi – Vendredi", hours: "7h00 – 18h00" },
    { days: "Samedi", hours: "8h00 – 17h00" },
    { days: "Dimanche", hours: "Fermé" },
  ],
} as const;

export const WEEKDAYS = [
  "Dimanche",
  "Lundi",
  "Mardi",
  "Mercredi",
  "Jeudi",
  "Vendredi",
  "Samedi",
] as const;
