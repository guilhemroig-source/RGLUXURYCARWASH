// Configuration de la roue de la fortune (module pur, client + serveur)

export type WheelSegment = {
  label: string;
  kind: "PERCENT" | "AMOUNT" | "FREE_SERVICE" | "NONE";
  value: number;
  weight: number; // probabilité relative
  color: string;
  win: boolean;
};

// L'ordre = l'ordre d'affichage des parts sur la roue.
export const WHEEL_SEGMENTS: WheelSegment[] = [
  { label: "-10 %", kind: "PERCENT", value: 10, weight: 24, color: "#2a78b7", win: true },
  { label: "Rejouez", kind: "NONE", value: 0, weight: 14, color: "#1f5e92", win: false },
  { label: "-5 €", kind: "AMOUNT", value: 5, weight: 20, color: "#5aa0da", win: true },
  { label: "Intérieur offert", kind: "FREE_SERVICE", value: 0, weight: 3, color: "#2b2e33", win: true },
  { label: "-15 %", kind: "PERCENT", value: 15, weight: 11, color: "#2a78b7", win: true },
  { label: "Dommage…", kind: "NONE", value: 0, weight: 14, color: "#1f5e92", win: false },
  { label: "-20 %", kind: "PERCENT", value: 20, weight: 10, color: "#5aa0da", win: true },
  { label: "Lavage offert", kind: "FREE_SERVICE", value: 0, weight: 2, color: "#2b2e33", win: true },
];

// Tirage pondéré : renvoie l'index du segment gagné.
export function pickSegmentIndex(rng: () => number = Math.random): number {
  const total = WHEEL_SEGMENTS.reduce((s, seg) => s + seg.weight, 0);
  let r = rng() * total;
  for (let i = 0; i < WHEEL_SEGMENTS.length; i++) {
    r -= WHEEL_SEGMENTS[i].weight;
    if (r <= 0) return i;
  }
  return WHEEL_SEGMENTS.length - 1;
}
