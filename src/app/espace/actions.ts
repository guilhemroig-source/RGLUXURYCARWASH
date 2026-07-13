"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { signToken, clearMemberSession, MAGIC_LINK_TTL_MS } from "@/lib/member";
import { sendMemberLink } from "@/lib/email";

function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export type LinkState = { sent?: boolean; error?: string };

export async function requestMemberLink(
  _prev: LinkState,
  formData: FormData,
): Promise<LinkState> {
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    return { error: "Email invalide." };
  }

  const customer = await db.customer.findFirst({
    where: { email },
    orderBy: { createdAt: "asc" },
  });

  // On envoie le lien seulement si un client existe, mais on répond toujours
  // de la même façon (pas de divulgation d'existence de compte).
  if (customer) {
    const token = signToken(customer.id, MAGIC_LINK_TTL_MS);
    const url = `${siteUrl()}/espace/verifier?token=${encodeURIComponent(token)}`;
    await sendMemberLink({ email, name: customer.firstName, url });
  }

  return { sent: true };
}

export async function memberLogout() {
  await clearMemberSession();
  redirect("/espace");
}
