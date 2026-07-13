import { db } from "@/lib/db";
import { createVoucher } from "@/lib/vouchers";
import { sendVoucherEmail, sendReviewRequest } from "@/lib/email";
import { VoucherKind, VoucherSource } from "@/generated/prisma/enums";

// Carte à tampons : 1 tampon par lavage réalisé, récompense au seuil.
export const LOYALTY_THRESHOLD = 10;
export const LOYALTY_REWARD_LABEL = "Nettoyage extérieur offert";

/**
 * Attribue le tampon de fidélité d'un rendez-vous passé au statut "Réalisé".
 * Idempotent grâce au flag countedForLoyalty. Émet une récompense au seuil.
 */
export async function awardLoyaltyForBooking(bookingId: string): Promise<void> {
  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    include: { customer: true },
  });
  if (!booking || booking.countedForLoyalty) return;

  await db.booking.update({
    where: { id: bookingId },
    data: { countedForLoyalty: true },
  });

  const customer = await db.customer.update({
    where: { id: booking.customerId },
    data: { loyaltyPoints: { increment: 1 } },
  });

  const customerName = `${customer.firstName} ${customer.lastName ?? ""}`.trim();

  // Demande d'avis Google (une seule fois par prestation)
  await sendReviewRequest({ email: customer.email, name: customerName });

  // Récompense atteinte ?
  if (customer.loyaltyPoints > 0 && customer.loyaltyPoints % LOYALTY_THRESHOLD === 0) {
    const voucher = await createVoucher({
      kind: VoucherKind.FREE_SERVICE,
      value: 0,
      label: LOYALTY_REWARD_LABEL,
      source: VoucherSource.LOYALTY,
      customerId: customer.id,
      email: customer.email,
      phone: customer.phone,
      expiresInDays: 180,
    });
    await sendVoucherEmail({
      email: customer.email,
      name: `${customer.firstName} ${customer.lastName ?? ""}`.trim(),
      code: voucher.code,
      label: voucher.label,
      reason: `Bravo, vous avez atteint ${LOYALTY_THRESHOLD} lavages !`,
    });
  }
}
