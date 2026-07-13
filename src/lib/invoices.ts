import { db } from "@/lib/db";

export { computeTotals, type LineInput } from "@/lib/invoice-calc";

// Génère le prochain numéro de facture de l'année (ex. 2026-0001)
export async function nextInvoiceNumber(date = new Date()): Promise<string> {
  const year = date.getFullYear();
  const prefix = `${year}-`;
  const last = await db.invoice.findMany({
    where: { number: { startsWith: prefix } },
    select: { number: true },
  });
  let max = 0;
  for (const { number } of last) {
    const seq = parseInt(number.slice(prefix.length), 10);
    if (!Number.isNaN(seq) && seq > max) max = seq;
  }
  return `${prefix}${String(max + 1).padStart(4, "0")}`;
}
