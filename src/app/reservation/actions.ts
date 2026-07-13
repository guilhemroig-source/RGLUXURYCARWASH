"use server";

import { db } from "@/lib/db";
import { getDayAvailability, type Slot } from "@/lib/availability";
import {
  placeBooking,
  type BookingInput,
  type BookingResult,
} from "@/lib/bookings";
import {
  findRedeemableVoucher,
  computeVoucherDiscount,
} from "@/lib/vouchers";
import { captureLead, markLeadConverted } from "@/lib/leads";

// Récupère les créneaux disponibles pour un service + un jour donné
export async function getSlots(
  serviceId: string,
  dateStr: string,
): Promise<Slot[]> {
  const service = await db.service.findUnique({
    where: { id: serviceId },
    select: { durationMin: true, active: true },
  });
  if (!service || !service.active) return [];
  return getDayAvailability(dateStr, service.durationMin);
}

export type ReservationInput = BookingInput;
export type ReservationResult = BookingResult;

export type VoucherCheck =
  | { ok: true; label: string; discount: number }
  | { ok: false; error: string };

/**
 * Valide un code promo pour un panier donné (prestation + options) et renvoie
 * la remise applicable, sans consommer le bon. La validation définitive et la
 * consommation ont lieu à la confirmation (placeBooking).
 */
export async function checkVoucher(
  code: string,
  serviceId: string,
  categoryId: string,
  options: { optionId: string; quantity: number }[] = [],
): Promise<VoucherCheck> {
  const lookup = await findRedeemableVoucher(code);
  if (!lookup.ok) return { ok: false, error: lookup.error };

  // Recalcule le prix côté serveur (jamais de confiance au prix client).
  const service = await db.service.findUnique({
    where: { id: serviceId },
    select: { active: true, prices: { where: { categoryId }, select: { price: true } } },
  });
  if (!service || !service.active || service.prices.length === 0) {
    return { ok: false, error: "Sélectionnez d'abord une prestation." };
  }
  const basePrice = service.prices[0].price;

  let optionsTotal = 0;
  if (options.length > 0) {
    const dbOptions = await db.serviceOption.findMany({
      where: { id: { in: options.map((o) => o.optionId) }, active: true },
      select: { id: true, price: true, hasQuantity: true },
    });
    for (const sel of options) {
      const opt = dbOptions.find((o) => o.id === sel.optionId);
      if (!opt) continue;
      optionsTotal += opt.price * (opt.hasQuantity ? sel.quantity : 1);
    }
  }

  const discount = computeVoucherDiscount(lookup.voucher, basePrice, optionsTotal);
  if (discount <= 0) {
    return { ok: false, error: "Ce bon ne s'applique pas à cette prestation." };
  }
  return { ok: true, label: lookup.voucher.label, discount };
}

export async function createReservation(
  input: ReservationInput,
): Promise<ReservationResult> {
  // Email obligatoire pour les réservations en ligne (confirmation + espace membre)
  const email = (input.email ?? "").trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { ok: false, error: "Un email valide est obligatoire." };
  }

  // Garde-fou : un créneau en ligne ne peut pas être dans le passé
  const start = new Date(input.startISO);
  if (Number.isNaN(start.getTime()) || start.getTime() <= Date.now()) {
    return { ok: false, error: "Créneau invalide ou passé." };
  }
  const result = await placeBooking({ ...input, email }, "ONLINE");
  // Réservation finalisée → le prospect n'a plus besoin d'être relancé.
  if (result.ok) {
    await markLeadConverted(email);
  }
  return result;
}

/**
 * Capture les coordonnées d'un visiteur en cours de réservation (avant
 * confirmation), pour pouvoir le relancer s'il abandonne.
 */
export async function saveLead(input: {
  firstName: string;
  lastName?: string;
  phone?: string;
  email: string;
  serviceName?: string | null;
  categoryLabel?: string | null;
  startISO?: string | null;
  step?: number;
}): Promise<void> {
  await captureLead(input);
}
