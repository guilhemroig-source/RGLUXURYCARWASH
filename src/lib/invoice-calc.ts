// Calculs de facture — module pur (utilisable côté client et serveur)

export type LineInput = {
  description: string;
  quantity: number;
  unitPrice: number;
};

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function computeTotals(lines: LineInput[], vatRate: number) {
  const subtotal = round2(
    lines.reduce((s, l) => s + (l.quantity || 0) * (l.unitPrice || 0), 0),
  );
  const vatAmount = round2((subtotal * (vatRate || 0)) / 100);
  const total = round2(subtotal + vatAmount);
  return { subtotal, vatAmount, total };
}
