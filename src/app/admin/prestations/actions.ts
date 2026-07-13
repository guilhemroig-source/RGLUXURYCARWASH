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
  services: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().trim().min(1, "Nom requis"),
      durationMin: z.number().int().min(5).max(600),
      active: z.boolean(),
      prices: z.array(
        z.object({
          categoryId: z.string().min(1),
          price: z.number().min(0),
        }),
      ),
    }),
  ),
});

export type SaveServicesInput = z.infer<typeof schema>;
export type SaveResult = { ok: true } | { ok: false; error: string };

export async function saveServices(
  input: SaveServicesInput,
): Promise<SaveResult> {
  await ensureAuth();
  const parsed = schema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Données invalides.",
    };
  }

  for (const svc of parsed.data.services) {
    await db.service.update({
      where: { id: svc.id },
      data: {
        name: svc.name,
        durationMin: svc.durationMin,
        active: svc.active,
      },
    });
    for (const p of svc.prices) {
      await db.servicePrice.upsert({
        where: {
          serviceId_categoryId: {
            serviceId: svc.id,
            categoryId: p.categoryId,
          },
        },
        update: { price: p.price },
        create: { serviceId: svc.id, categoryId: p.categoryId, price: p.price },
      });
    }
  }

  revalidatePath("/");
  revalidatePath("/reservation");
  revalidatePath("/admin/prestations");
  return { ok: true };
}
