"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { auth } from "@/auth";

async function ensureAuth() {
  const session = await auth();
  if (!session?.user) throw new Error("Non autorisé");
}

const schema = z.object({
  hours: z.array(
    z.object({
      weekday: z.number().int().min(0).max(6),
      isOpen: z.boolean(),
      openMin: z.number().int().min(0).max(1440),
      closeMin: z.number().int().min(0).max(1440),
    }),
  ),
});

export type SaveHoursInput = z.infer<typeof schema>;
export type SaveResult = { ok: true } | { ok: false; error: string };

export async function saveHours(input: SaveHoursInput): Promise<SaveResult> {
  await ensureAuth();
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "Données invalides." };
  }

  for (const h of parsed.data.hours) {
    if (h.isOpen && h.closeMin <= h.openMin) {
      return {
        ok: false,
        error: "L'heure de fermeture doit être après l'ouverture.",
      };
    }
    await db.businessHours.upsert({
      where: { weekday: h.weekday },
      update: { isOpen: h.isOpen, openMin: h.openMin, closeMin: h.closeMin },
      create: h,
    });
  }

  revalidatePath("/");
  revalidatePath("/reservation");
  revalidatePath("/admin/horaires");
  return { ok: true };
}
