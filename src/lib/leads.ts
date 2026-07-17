import { db } from "@/lib/db";
import { sendLeadNotificationToBusiness } from "@/lib/email";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Ne pas re-notifier le commerce plus d'une fois par heure pour un même prospect.
const OWNER_NOTIFY_COOLDOWN_MS = 60 * 60 * 1000;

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

/**
 * Capture le prospect ET notifie le commerce s'il abandonne à l'étape
 * coordonnées. Appelé depuis /api/lead (sendBeacon à la fermeture de page).
 * Anti-doublon : une notification au commerce par prospect et par heure.
 */
export async function captureLeadAndNotifyOwner(
  input: CaptureLeadInput,
): Promise<void> {
  const email = input.email.trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return;
  if (!input.firstName.trim()) return;

  await captureLead(input);

  const lead = await db.lead.findUnique({ where: { email } });
  if (!lead || lead.converted) return;

  const now = Date.now();
  const recentlyNotified =
    lead.ownerNotifiedAt &&
    now - lead.ownerNotifiedAt.getTime() < OWNER_NOTIFY_COOLDOWN_MS;
  if (recentlyNotified) return;

  await sendLeadNotificationToBusiness({
    firstName: lead.firstName,
    lastName: lead.lastName,
    phone: lead.phone,
    email: lead.email,
    serviceName: lead.serviceName,
    categoryLabel: lead.categoryLabel,
    startISO: lead.startISO,
  });
  await db.lead.update({
    where: { email },
    data: { ownerNotifiedAt: new Date() },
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
