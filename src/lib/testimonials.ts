// Avis clients 5 étoiles affichés dans le carrousel de la page d'accueil.
// Pour ajouter/modifier un avis, éditez simplement ce tableau.
export type Testimonial = {
  name: string;
  text: string;
  vehicle?: string; // véhicule / prestation (facultatif)
};

export const TESTIMONIALS: Testimonial[] = [
  {
    name: "Julien M.",
    vehicle: "Nettoyage complet · BMW Série 3",
    text: "Travail impeccable, ma voiture n'avait jamais été aussi propre. Intérieur comme neuf, aucune micro-rayure. Je recommande les yeux fermés.",
  },
  {
    name: "Sophie L.",
    vehicle: "Traitement céramique · Audi Q5",
    text: "Le rendu après le traitement céramique est bluffant, l'eau glisse sur la carrosserie. Accueil très pro et prix justes. Un grand merci !",
  },
  {
    name: "Karim B.",
    vehicle: "Nettoyage intérieur · Renault Espace",
    text: "Avec deux enfants la banquette arrière était un désastre… ils ont fait des miracles. Ponctuels et minutieux, je reviendrai c'est certain.",
  },
  {
    name: "Camille R.",
    vehicle: "Teintage vitres · Peugeot 308",
    text: "Pose des vitres teintées nickel, finition parfaite et sans bulle. Équipe à l'écoute qui prend le temps de bien conseiller. Top !",
  },
  {
    name: "Thomas D.",
    vehicle: "Nettoyage extérieur · Mercedes Classe A",
    text: "Lavage à la main d'une grande qualité, on sent le souci du détail. Jantes et bas de caisse parfaits. Rapport qualité-prix imbattable à Narbonne.",
  },
  {
    name: "Élodie F.",
    vehicle: "Nettoyage complet · Fiat 500",
    text: "Réservation en ligne super simple et voiture rendue étincelante à l'heure prévue. Des gens passionnés et sympathiques, ça fait plaisir.",
  },
  {
    name: "Nicolas P.",
    vehicle: "Traitement céramique · Tesla Model 3",
    text: "Prestation haut de gamme, résultat digne d'un concessionnaire. La peinture brille comme au premier jour. Service premium, je suis conquis.",
  },
  {
    name: "Laura V.",
    vehicle: "Nettoyage intérieur · Volkswagen Golf",
    text: "Odeur de neuf, plastiques nourris, sièges impeccables. On voit qu'ils aiment ce qu'ils font. Meilleur car wash de la région sans hésiter.",
  },
];
