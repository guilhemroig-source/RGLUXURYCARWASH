import { z } from "zod";
import { db } from "@/lib/db";
import { getDayAvailability } from "@/lib/availability";
import { sendBookingConfirmation } from "@/lib/email";
import {
  findRedeemableVoucher,
  computeVoucherDiscount,
} from "@/lib/vouchers";
import { BookingStatus, VoucherStatus } from "@/generated/prisma/enums";

// "YYYY-MM-DD" en heure locale à partir d'une Date
export function localDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export const bookingSchema = z.object({
  serviceId: z.string().min(1),
  categoryId: z.string().min(1),
  startISO: z.string().datetime(),
  firstName: z.string().trim().min(1, "Prénom requis"),
  lastName: z.string().trim().optional(),
  phone: z.string().trim().min(6, "Téléphone requis"),
  email: z.string().trim().email("Email invalide").optional().or(z.literal("")),
  makeModel: z.string().trim().optional(),
  plate: z.string().trim().optional(),
  notes: z.string().trim().optional(),
  voucherCode: z.string().trim().optional(),
  options: z
    .array(
      z.object({
        optionId: z.string().min(1),
        quantity: z.number().int().min(1).max(20),
      }),
    )
    .optional(),
});

export type BookingInput = z.infer<typeof bookingSchema>;

export type BookingResult =
  | { ok: true; bookingId: string }
  | { ok: false; error: string };

/**
 * Crée un rendez-vous (logique partagée site public / admin).
 * Re-vérifie la disponibilité du créneau pour éviter les doublons.
 */
export async function placeBooking(
  input: BookingInput,
  source: "ONLINE" | "ADMIN",
): Promise<BookingResult> {
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Données invalides.",
    };
  }
  const data = parsed.data;

  const service = await db.service.findUnique({
    where: { id: data.serviceId },
    select: {
      name: true,
      durationMin: true,
      active: true,
      prices: {
        where: { categoryId: data.categoryId },
        select: { price: true },
      },
    },
  });
  if (!service || !service.active || service.prices.length === 0) {
    return { ok: false, error: "Prestation indisponible." };
  }

  const start = new Date(data.startISO);
  if (Number.isNaN(start.getTime())) {
    return { ok: false, error: "Créneau invalide." };
  }
  const end = new Date(start.getTime() + service.durationMin * 60_000);

  // Re-vérifie la disponibilité (anti double-réservation)
  const slots = await getDayAvailability(localDateStr(start), service.durationMin);
  const stillFree = slots.some((s) => s.startISO === start.toISOString());
  if (!stillFree) {
    return {
      ok: false,
      error: "Ce créneau n'est plus disponible. Choisissez-en un autre.",
    };
  }

  const basePrice = service.prices[0].price;

  // Options choisies (validées contre la base, prix figés)
  const selected = data.options ?? [];
  const optionRows: { optionId: string; name: string; price: number; quantity: number }[] = [];
  if (selected.length > 0) {
    const dbOptions = await db.serviceOption.findMany({
      where: { id: { in: selected.map((o) => o.optionId) }, active: true },
    });
    for (const sel of selected) {
      const opt = dbOptions.find((o) => o.id === sel.optionId);
      if (!opt) continue;
      const qty = opt.hasQuantity ? sel.quantity : 1;
      optionRows.push({
        optionId: opt.id,
        name: opt.name,
        price: opt.price,
        quantity: qty,
      });
    }
  }
  const optionsTotal = optionRows.reduce((s, o) => s + o.price * o.quantity, 0);
  const grossPrice = basePrice + optionsTotal;

  // Code promo éventuel : on revalide côté serveur et on calcule la remise.
  let discount = 0;
  let voucherId: string | null = null;
  const rawVoucher = data.voucherCode?.trim();
  if (rawVoucher) {
    const lookup = await findRedeemableVoucher(rawVoucher);
    if (!lookup.ok) {
      return { ok: false, error: lookup.error };
    }
    discount = computeVoucherDiscount(lookup.voucher, basePrice, optionsTotal);
    voucherId = lookup.voucher.id;
  }
  const price = Math.max(0, grossPrice - discount);

  const email = data.email && data.email.length > 0 ? data.email : null;

  const existing = await db.customer.findFirst({
    where: { phone: data.phone },
    orderBy: { createdAt: "asc" },
  });

  const customer = existing
    ? await db.customer.update({
        where: { id: existing.id },
        data: {
          firstName: data.firstName,
          lastName: data.lastName || existing.lastName,
          email: email ?? existing.email,
        },
      })
    : await db.customer.create({
        data: {
          firstName: data.firstName,
          lastName: data.lastName || null,
          phone: data.phone,
          email,
        },
      });

  const vehicle = await db.vehicle.create({
    data: {
      customerId: customer.id,
      categoryId: data.categoryId,
      makeModel: data.makeModel || null,
      plate: data.plate || null,
    },
  });

  const booking = await db.$transaction(async (tx) => {
    // Si un bon est appliqué, on le consomme de façon atomique : le passage
    // ACTIVE → USED n'aboutit que s'il est encore actif (anti double-usage).
    if (voucherId) {
      const consumed = await tx.voucher.updateMany({
        where: { id: voucherId, status: VoucherStatus.ACTIVE },
        data: { status: VoucherStatus.USED, usedAt: new Date() },
      });
      if (consumed.count === 0) {
        throw new Error("VOUCHER_UNAVAILABLE");
      }
    }

    return tx.booking.create({
      data: {
        startAt: start,
        endAt: end,
        durationMin: service.durationMin,
        status: BookingStatus.CONFIRMED,
        price,
        discount,
        voucherId,
        serviceId: data.serviceId,
        categoryId: data.categoryId,
        customerId: customer.id,
        vehicleId: vehicle.id,
        source,
        notes: data.notes || null,
        options: {
          create: optionRows.map((o) => ({
            optionId: o.optionId,
            name: o.name,
            price: o.price,
            quantity: o.quantity,
          })),
        },
      },
    });
  }).catch((err: unknown) => {
    if (err instanceof Error && err.message === "VOUCHER_UNAVAILABLE") {
      return null;
    }
    throw err;
  });

  if (!booking) {
    return { ok: false, error: "Ce code promo vient d'être utilisé." };
  }

  // Email de confirmation (ne bloque pas la réservation en cas d'échec)
  const category = await db.vehicleCategory.findUnique({
    where: { id: data.categoryId },
    select: { label: true },
  });
  await sendBookingConfirmation({
    customerEmail: customer.email,
    customerName: `${customer.firstName} ${customer.lastName ?? ""}`.trim(),
    serviceName: service.name,
    categoryLabel: category?.label ?? "",
    startAt: start,
    price,
    discount,
  });

  return { ok: true, bookingId: booking.id };
}
