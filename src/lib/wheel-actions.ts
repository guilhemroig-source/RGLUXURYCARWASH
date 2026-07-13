"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { createVoucher } from "@/lib/vouchers";
import { sendVoucherEmail } from "@/lib/email";
import { WHEEL_SEGMENTS, pickSegmentIndex } from "@/lib/wheel";
import { VoucherKind, VoucherSource } from "@/generated/prisma/enums";

const emailSchema = z.string().trim().email();

export type SpinResult = {
  index: number;
  label: string;
  win: boolean;
  code: string | null;
};

export async function spinWheel(email: string): Promise<SpinResult> {
  const parsed = emailSchema.safeParse(email);
  if (!parsed.success) {
    throw new Error("Email invalide");
  }
  const cleanEmail = parsed.data.toLowerCase();

  // Anti-abus simple : un seul tirage gagnant actif par email tous les 7 jours
  const recent = await db.voucher.findFirst({
    where: {
      email: cleanEmail,
      source: VoucherSource.WHEEL,
      createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
    },
  });

  const index = pickSegmentIndex();
  const seg = WHEEL_SEGMENTS[index];

  // Si déjà joué récemment, on force un segment non gagnant (sans créer de bon)
  if (recent) {
    const loseIndex = WHEEL_SEGMENTS.findIndex((s) => !s.win);
    return {
      index: loseIndex,
      label: "Déjà joué cette semaine",
      win: false,
      code: null,
    };
  }

  if (!seg.win) {
    return { index, label: seg.label, win: false, code: null };
  }

  // Rattache à un client existant si l'email est connu
  const customer = await db.customer.findFirst({
    where: { email: cleanEmail },
    orderBy: { createdAt: "asc" },
  });

  const voucher = await createVoucher({
    kind: seg.kind as VoucherKind,
    value: seg.value,
    label: seg.label,
    source: VoucherSource.WHEEL,
    customerId: customer?.id ?? null,
    email: cleanEmail,
    expiresInDays: 60,
  });

  await sendVoucherEmail({
    email: cleanEmail,
    name: customer ? customer.firstName : undefined,
    code: voucher.code,
    label: seg.label,
    reason: "Félicitations, la roue vous sourit ! 🎉",
  });

  return { index, label: seg.label, win: true, code: voucher.code };
}
