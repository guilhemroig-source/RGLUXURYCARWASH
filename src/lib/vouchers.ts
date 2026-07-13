import { db } from "@/lib/db";
import {
  VoucherKind,
  VoucherSource,
  VoucherStatus,
} from "@/generated/prisma/enums";
import type { VoucherModel as Voucher } from "@/generated/prisma/models";

// Caractères sans ambiguïté (pas de 0/O/1/I)
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function randomCode(len = 5): string {
  let s = "";
  for (let i = 0; i < len; i++) {
    s += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return `RG-${s}`;
}

async function uniqueCode(): Promise<string> {
  for (let i = 0; i < 10; i++) {
    const code = randomCode();
    const exists = await db.voucher.findUnique({ where: { code } });
    if (!exists) return code;
  }
  // fallback très improbable
  return randomCode(7);
}

export type CreateVoucherInput = {
  kind: VoucherKind;
  value: number;
  label: string;
  source: VoucherSource;
  customerId?: string | null;
  email?: string | null;
  phone?: string | null;
  expiresInDays?: number;
};

export async function createVoucher(input: CreateVoucherInput) {
  const code = await uniqueCode();
  const expiresAt = input.expiresInDays
    ? new Date(Date.now() + input.expiresInDays * 24 * 60 * 60 * 1000)
    : null;

  return db.voucher.create({
    data: {
      code,
      label: input.label,
      kind: input.kind,
      value: input.value,
      source: input.source,
      customerId: input.customerId ?? null,
      email: input.email ?? null,
      phone: input.phone ?? null,
      expiresAt,
    },
  });
}

/** Normalise un code saisi par le client (majuscules, sans espaces). */
export function normalizeVoucherCode(code: string): string {
  return code.trim().toUpperCase().replace(/\s+/g, "");
}

/**
 * Calcule la remise (en €) qu'un bon applique sur un panier donné.
 * - PERCENT : pourcentage du total
 * - AMOUNT : montant fixe, plafonné au total
 * - FREE_SERVICE : la prestation de base est offerte (options toujours dues)
 * La remise ne dépasse jamais le total (prix final >= 0).
 */
export function computeVoucherDiscount(
  voucher: Pick<Voucher, "kind" | "value">,
  basePrice: number,
  optionsTotal: number,
): number {
  const total = basePrice + optionsTotal;
  let discount = 0;
  switch (voucher.kind) {
    case VoucherKind.PERCENT:
      discount = Math.round((total * voucher.value) / 100);
      break;
    case VoucherKind.AMOUNT:
      discount = voucher.value;
      break;
    case VoucherKind.FREE_SERVICE:
      discount = basePrice;
      break;
  }
  return Math.max(0, Math.min(discount, total));
}

export type VoucherLookup =
  | { ok: true; voucher: Voucher }
  | { ok: false; error: string };

/**
 * Recherche un bon utilisable à partir d'un code saisi.
 * Vérifie l'existence, le statut ACTIVE et la date d'expiration.
 * Ne divulgue pas d'info sur le bénéficiaire : tout code actif et valide passe.
 */
export async function findRedeemableVoucher(
  rawCode: string,
  now = new Date(),
): Promise<VoucherLookup> {
  const code = normalizeVoucherCode(rawCode);
  if (!code) return { ok: false, error: "Entrez un code promo." };

  const voucher = await db.voucher.findUnique({ where: { code } });
  if (!voucher) return { ok: false, error: "Code promo introuvable." };

  if (voucher.status === VoucherStatus.USED) {
    return { ok: false, error: "Ce code a déjà été utilisé." };
  }
  if (
    voucher.status === VoucherStatus.EXPIRED ||
    (voucher.expiresAt && voucher.expiresAt.getTime() < now.getTime())
  ) {
    return { ok: false, error: "Ce code promo a expiré." };
  }
  if (voucher.status !== VoucherStatus.ACTIVE) {
    return { ok: false, error: "Ce code promo n'est pas valide." };
  }

  return { ok: true, voucher };
}
