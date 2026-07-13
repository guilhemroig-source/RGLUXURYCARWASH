"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { auth } from "@/auth";
import { OptionGroup } from "@/generated/prisma/enums";

async function ensureAuth() {
  const session = await auth();
  if (!session?.user) throw new Error("Non autorisé");
}

const schema = z.object({
  options: z.array(
    z.object({
      id: z.string().optional(), // vide = nouvelle option
      name: z.string().trim().min(1, "Nom requis"),
      price: z.number().min(0),
      group: z.enum(["INTERIEUR", "EXTERIEUR", "BOTH"]),
      hasQuantity: z.boolean(),
      active: z.boolean(),
    }),
  ),
});

export type SaveOptionsInput = z.infer<typeof schema>;
export type SaveResult = { ok: true } | { ok: false; error: string };

export async function saveOptions(
  input: SaveOptionsInput,
): Promise<SaveResult> {
  await ensureAuth();
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Données invalides.",
    };
  }

  let sortKey = 0;
  for (const o of parsed.data.options) {
    const data = {
      name: o.name,
      price: o.price,
      group: o.group as OptionGroup,
      hasQuantity: o.hasQuantity,
      active: o.active,
      sortKey: sortKey++,
    };
    if (o.id) {
      await db.serviceOption.update({ where: { id: o.id }, data });
    } else {
      await db.serviceOption.create({ data });
    }
  }

  revalidatePath("/");
  revalidatePath("/reservation");
  revalidatePath("/admin/options");
  return { ok: true };
}

export async function deleteOption(id: string) {
  await ensureAuth();
  // On désactive plutôt que supprimer si l'option a déjà été utilisée
  const used = await db.bookingOption.count({ where: { optionId: id } });
  if (used > 0) {
    await db.serviceOption.update({ where: { id }, data: { active: false } });
  } else {
    await db.serviceOption.delete({ where: { id } });
  }
  revalidatePath("/admin/options");
}
