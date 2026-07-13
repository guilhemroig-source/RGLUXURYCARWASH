import { BUSINESS } from "@/lib/business";
import { TESTIMONIALS } from "@/lib/testimonials";
import type { ServiceWithPrices } from "@/lib/catalog";

// Données structurées schema.org pour le référencement local (Google).
// Rendu en <script type="application/ld+json"> — voir doc Next.js "JSON-LD".
export function StructuredData({
  services = [],
}: {
  services?: ServiceWithPrices[];
}) {
  const offers = services
    .map((s) => {
      const prices = Object.values(s.prices).filter((p) => p != null);
      if (prices.length === 0) return null;
      return {
        "@type": "Offer",
        priceCurrency: "EUR",
        price: Math.min(...prices),
        itemOffered: {
          "@type": "Service",
          name: s.name,
          ...(s.description ? { description: s.description } : {}),
        },
      };
    })
    .filter(Boolean);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "AutoWash",
    "@id": `${BUSINESS.url}/#business`,
    name: BUSINESS.name,
    description: BUSINESS.tagline,
    url: BUSINESS.url,
    image: `${BUSINESS.url}/hero.jpg`,
    logo: `${BUSINESS.url}/logo.jpg`,
    telephone: BUSINESS.phoneHref.replace("tel:", ""),
    email: BUSINESS.email,
    priceRange: BUSINESS.priceRange,
    currenciesAccepted: "EUR",
    address: {
      "@type": "PostalAddress",
      streetAddress: BUSINESS.streetAddress,
      postalCode: BUSINESS.postalCode,
      addressLocality: BUSINESS.addressLocality,
      addressRegion: BUSINESS.addressRegion,
      addressCountry: BUSINESS.addressCountry,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: BUSINESS.geo.lat,
      longitude: BUSINESS.geo.lng,
    },
    areaServed: {
      "@type": "City",
      name: "Narbonne",
    },
    openingHoursSpecification: BUSINESS.openingHours.map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: h.days,
      opens: h.opens,
      closes: h.closes,
    })),
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: BUSINESS.rating.value,
      reviewCount: BUSINESS.rating.count,
      bestRating: 5,
      worstRating: 1,
    },
    review: TESTIMONIALS.slice(0, 5).map((t) => ({
      "@type": "Review",
      author: { "@type": "Person", name: t.name },
      reviewRating: { "@type": "Rating", ratingValue: 5, bestRating: 5 },
      reviewBody: t.text,
    })),
    ...(offers.length > 0 ? { makesOffer: offers } : {}),
    sameAs: [BUSINESS.googleReviewUrl],
  };

  return (
    <script
      type="application/ld+json"
      // Échappe "<" pour éviter toute injection (recommandation Next.js)
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
      }}
    />
  );
}
