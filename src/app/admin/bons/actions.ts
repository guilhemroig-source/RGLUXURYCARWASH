"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { auth } from "@/auth";
import { VoucherStatus } from "@/generated/prisma/enums";

async function ensureAuth() {
  const session = await auth();
  if (!session?.user) throw new Error("Non autorisé");
}

export async function setVoucherStatus(id: string, status: string) {
  await ensureAuth();
  if (!Object.values(VoucherStatus).includes(status as VoucherStatus)) {
    throw new Error("Statut invalide");
  }
  await db.voucher.update({
    where: { id },
    data: {
      status: status as VoucherStatus,
      usedAt: status === VoucherStatus.USED ? new Date() : null,
    },
  });
  revalidatePath("/admin/bons");
  revalidatePath("/admin/clients");
}
