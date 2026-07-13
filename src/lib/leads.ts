import { db } from "@/lib/db";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export type CaptureLeadInput = {
  firstName: string;
  lastName?: string;
  phone?: string;
  email: string;
  serviceName?: string | null;
  categoryLabel?: string | null;
  startISO?: string | null;
  step?: number;
};

/**
 * Enregistre (ou met à jour) les coordonnées d'un visiteur qui a saisi ses
 * infos de réservation. Dédoublonné par email. Si le prospect revient, on
 * réactive la relance (converted → false).
 */
export async function captureLead(input: CaptureLeadInput): Promise<void> {
  const email = input.email.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return;
  if (!input.firstName.trim()) return;

  const data = {
    firstName: input.firstName.trim(),
    lastName: input.lastName?.trim() || null,
    phone: input.phone?.trim() || null,
    serviceName: input.serviceName ?? null,
    categoryLabel: input.categoryLabel ?? null,
    startISO: input.startISO ?? null,
    step: input.step ?? 0,
  };

  await db.lead.upsert({
    where: { email },
    create: { email, ...data },
    // Un nouveau passage réinitialise la relance
    update: { ...data, converted: false, relanceSentAt: null },
  });
}

/** Marque le prospect comme converti (réservation finalisée). */
export async function markLeadConverted(email: string | null): Promise<void> {
  if (!email) return;
  const normalized = email.trim().toLowerCase();
  await db.lead.updateMany({
    where: { email: normalized },
    data: { converted: true },
  });
}
