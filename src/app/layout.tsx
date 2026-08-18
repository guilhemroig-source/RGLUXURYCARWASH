import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { BUSINESS } from "@/lib/business";
import { PageViewTracker } from "@/components/page-view-tracker";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const TITLE = "RG Luxury Car Wash — Nettoyage automobile à Narbonne";
const DESCRIPTION =
  "Lavage auto à la main, nettoyage intérieur & extérieur, traitement céramique et teintage de vitres à Narbonne. Travail soigné, sans rouleau. Réservez votre créneau en ligne.";

export const metadata: Metadata = {
  metadataBase: new URL(BUSINESS.url),
  title: TITLE,
  description: DESCRIPTION,
  applicationName: BUSINESS.name,
  keywords: [
    "nettoyage automobile Narbonne",
    "lavage auto Narbonne",
    "car wash Narbonne",
    "lavage à la main Narbonne",
    "traitement céramique Narbonne",
    "teintage vitres Narbonne",
    "detailing auto Narbonne",
    "nettoyage intérieur voiture",
    "nettoyage extérieur voiture",
    "RG Luxury Car Wash",
  ],
  authors: [{ name: BUSINESS.name }],
  creator: BUSINESS.name,
  publisher: BUSINESS.name,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "fr_FR",
    url: BUSINESS.url,
    siteName: BUSINESS.name,
    title: TITLE,
    description: DESCRIPTION,
    images: [
      {
        url: "/hero.jpg",
        width: 1200,
        height: 630,
        alt: "RG Luxury Car Wash — Nettoyage automobile à Narbonne",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/hero.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  // Renseignez GOOGLE_SITE_VERIFICATION pour valider Google Search Console
  ...(process.env.GOOGLE_SITE_VERIFICATION
    ? { verification: { google: process.env.GOOGLE_SITE_VERIFICATION } }
    : {}),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        {children}
        <PageViewTracker />
      </body>
    </html>
  );
}
