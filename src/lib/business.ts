// Informations de l'entreprise (centralisées)
export const BUSINESS = {
  name: "RG Luxury Car Wash",
  tagline: "Nettoyage automobile haut de gamme à Narbonne",
  address: "PROVILOG — ZI La Coupe, Rue Antoine Laurent de Lavoisier, 11100 Narbonne",
  phone: "06 44 64 21 14",
  phoneHref: "tel:+33644642114",
  email: "contact@rgluxurycarwash.com",
  googleReviewUrl: "https://g.page/r/CUXsCiy1F2FxEAE/review",
  hoursLabel: [
    { days: "Lundi – Vendredi", hours: "7h00 – 18h00" },
    { days: "Samedi", hours: "Sur rendez-vous" },
    { days: "Dimanche", hours: "Fermé" },
  ],

  // --- SEO / données structurées (schema.org) ---
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.rgluxurycarwash.com",
  streetAddress: "ZI La Coupe, Rue Antoine Laurent de Lavoisier",
  postalCode: "11100",
  addressLocality: "Narbonne",
  addressRegion: "Occitanie",
  addressCountry: "FR",
  // Coordonnées approximatives de Narbonne — à affiner avec l'adresse exacte
  geo: { lat: 43.1765, lng: 2.9986 },
  priceRange: "€€",
  rating: { value: 5.0, count: 70 },
  // Horaires lisibles par les moteurs (schema.org openingHoursSpecification)
  openingHours: [
    {
      days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
      opens: "07:00",
      closes: "18:00",
    },
    // Samedi : uniquement sur rendez-vous (pas d'horaires fixes affichés aux moteurs)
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
