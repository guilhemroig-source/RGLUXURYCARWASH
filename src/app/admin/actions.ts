"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { auth, signOut } from "@/auth";
import { getDayAvailability, type Slot } from "@/lib/availability";
import { placeBooking, type BookingInput, type BookingResult } from "@/lib/bookings";
import { awardLoyaltyForBooking } from "@/lib/loyalty";
import {
  runReminders,
  runAppointmentReminders,
  runAbandonedLeadReminders,
} from "@/lib/reminders";
import { sendAbandonedBookingEmail } from "@/lib/email";
import { BookingStatus } from "@/generated/prisma/enums";

async function ensureAuth() {
  const session = await auth();
  if (!session?.user) throw new Error("Non autorisé");
}

const VALID_STATUSES = new Set<string>(Object.values(BookingStatus));

export async function setBookingStatus(bookingId: string, status: string) {
  await ensureAuth();
  if (!VALID_STATUSES.has(status)) throw new Error("Statut invalide");
  await db.booking.update({
    where: { id: bookingId },
    data: { status: status as BookingStatus },
  });
  // Tampon fidélité au passage "Réalisé"
  if (status === BookingStatus.DONE) {
    await awardLoyaltyForBooking(bookingId);
  }
  revalidatePath("/admin");
  revalidatePath("/admin/agenda");
}

export async function getAdminSlots(
  serviceId: string,
  dateStr: string,
): Promise<Slot[]> {
  await ensureAuth();
  const service = await db.service.findUnique({
    where: { id: serviceId },
    select: { durationMin: true },
  });
  if (!service) return [];
  return getDayAvailability(dateStr, service.durationMin);
}

export async function createAdminBooking(
  input: BookingInput,
): Promise<BookingResult> {
  await ensureAuth();
  const result = await placeBooking(input, "ADMIN");
  if (result.ok) {
    revalidatePath("/admin");
    revalidatePath("/admin/agenda");
  }
  return result;
}

export async function runRemindersAction() {
  await ensureAuth();
  const appointment = await runAppointmentReminders();
  const reengagement = await runReminders();
  const abandoned = await runAbandonedLeadReminders();
  return { sent: appointment.sent + reengagement.sent + abandoned.sent };
}

/** Change le statut d'une demande de devis (NEW / HANDLED). */
export async function setQuoteStatus(id: string, status: string) {
  await ensureAuth();
  if (status !== "NEW" && status !== "HANDLED") {
    throw new Error("Statut invalide");
  }
  await db.quoteRequest.update({ where: { id }, data: { status } });
  revalidatePath("/admin/devis");
}

/** Relance manuelle d'un prospect abandonné depuis l'admin. */
export async function relanceLeadAction(leadId: string) {
  await ensureAuth();
  const lead = await db.lead.findUnique({ where: { id: leadId } });
  if (!lead) throw new Error("Prospect introuvable");

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  await sendAbandonedBookingEmail({
    email: lead.email,
    name: lead.firstName,
    serviceName: lead.serviceName,
    bookingUrl: `${siteUrl}/reservation`,
  });
  await db.lead.update({
    where: { id: leadId },
    data: { relanceSentAt: new Date() },
  });
  revalidatePath("/admin/prospects");
}

export type PasswordState = { ok?: boolean; error?: string };

export async function changePassword(
  _prev: PasswordState,
  formData: FormData,
): Promise<PasswordState> {
  const session = await auth();
  if (!session?.user?.email) return { error: "Non autorisé." };

  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (next.length < 8) {
    return { error: "Le nouveau mot de passe doit faire au moins 8 caractères." };
  }
  if (next !== confirm) {
    return { error: "Les deux mots de passe ne correspondent pas." };
  }

  const user = await db.user.findUnique({
    where: { email: session.user.email },
  });
  if (!user) return { error: "Compte introuvable." };

  const valid = await bcrypt.compare(current, user.password);
  if (!valid) return { error: "Mot de passe actuel incorrect." };

  await db.user.update({
    where: { id: user.id },
    data: { password: await bcrypt.hash(next, 10) },
  });
  return { ok: true };
}

export async function logout() {
  await signOut({ redirectTo: "/login" });
}
