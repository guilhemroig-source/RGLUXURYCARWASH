import { db } from "@/lib/db";
import {
  sendCleaningReminder,
  sendAppointmentReminder,
  sendAbandonedBookingEmail,
} from "@/lib/email";
import { BookingStatus } from "@/generated/prisma/enums";

// Rappeler ~6 semaines après le dernier lavage, au plus une fois par mois.
export const REMINDER_AFTER_DAYS = 42;
export const REMINDER_COOLDOWN_DAYS = 30;

// Relancer une réservation abandonnée après ce délai d'inactivité.
export const ABANDON_RELANCE_AFTER_MIN = 30;

const DAY = 24 * 60 * 60 * 1000;

function siteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.rgluxurycarwash.com";
}

export type ReminderRun = { candidates: number; sent: number };

// Fenêtre d'envoi du rappel de RDV : on relance les RDV à venir dans <48h.
const APPOINTMENT_WINDOW_H = 48;

/**
 * Envoie un rappel pour les rendez-vous confirmés à venir dans les prochaines
 * 48h, qui n'ont pas encore reçu de rappel.
 */
export async function runAppointmentReminders(
  now = new Date(),
): Promise<ReminderRun> {
  const horizon = new Date(now.getTime() + APPOINTMENT_WINDOW_H * 60 * 60 * 1000);

  const bookings = await db.booking.findMany({
    where: {
      startAt: { gte: now, lte: horizon },
      reminderSentAt: null,
      status: { in: [BookingStatus.CONFIRMED, BookingStatus.PENDING] },
    },
    include: { customer: true, service: true },
  });

  let sent = 0;
  for (const b of bookings) {
    if (!b.customer.email) continue;
    await sendAppointmentReminder({
      customerEmail: b.customer.email,
      customerName: b.customer.firstName,
      serviceName: b.service.name,
      startAt: b.startAt,
    });
    await db.booking.update({
      where: { id: b.id },
      data: { reminderSentAt: now },
    });
    sent++;
  }

  return { candidates: bookings.length, sent };
}

/**
 * Envoie un rappel aux clients dont le dernier lavage remonte à plus de
 * REMINDER_AFTER_DAYS, qui ont un email, pas de RDV à venir, et qui n'ont pas
 * déjà été relancés récemment.
 */
export async function runReminders(now = new Date()): Promise<ReminderRun> {
  const customers = await db.customer.findMany({
    where: { email: { not: null } },
    include: {
      bookings: { select: { startAt: true, status: true } },
    },
  });

  let sent = 0;
  let candidates = 0;

  for (const c of customers) {
    const doneDates = c.bookings
      .filter((b) => b.status === BookingStatus.DONE)
      .map((b) => b.startAt.getTime());
    if (doneDates.length === 0) continue;

    const lastDone = Math.max(...doneDates);
    const daysSince = (now.getTime() - lastDone) / DAY;
    if (daysSince < REMINDER_AFTER_DAYS) continue;

    // Pas de RDV à venir
    const hasUpcoming = c.bookings.some(
      (b) =>
        b.startAt.getTime() >= now.getTime() &&
        (b.status === BookingStatus.CONFIRMED ||
          b.status === BookingStatus.PENDING),
    );
    if (hasUpcoming) continue;

    // Pas déjà relancé récemment
    if (
      c.lastReminderAt &&
      now.getTime() - c.lastReminderAt.getTime() < REMINDER_COOLDOWN_DAYS * DAY
    ) {
      continue;
    }

    candidates++;
    await sendCleaningReminder({
      email: c.email,
      name: c.firstName,
      weeksSince: Math.round(daysSince / 7),
      bookingUrl: `${siteUrl()}/reservation`,
    });
    await db.customer.update({
      where: { id: c.id },
      data: { lastReminderAt: now },
    });
    sent++;
  }

  return { candidates, sent };
}

/**
 * Relance par email les prospects qui ont saisi leurs coordonnées sans
 * finaliser leur réservation depuis plus de ABANDON_RELANCE_AFTER_MIN minutes,
 * et qui n'ont pas encore été relancés.
 */
export async function runAbandonedLeadReminders(
  now = new Date(),
): Promise<ReminderRun> {
  const staleBefore = new Date(
    now.getTime() - ABANDON_RELANCE_AFTER_MIN * 60 * 1000,
  );

  const leads = await db.lead.findMany({
    where: {
      converted: false,
      relanceSentAt: null,
      updatedAt: { lte: staleBefore },
    },
  });

  let sent = 0;
  for (const lead of leads) {
    await sendAbandonedBookingEmail({
      email: lead.email,
      name: lead.firstName,
      serviceName: lead.serviceName,
      bookingUrl: `${siteUrl()}/reservation`,
    });
    await db.lead.update({
      where: { id: lead.id },
      data: { relanceSentAt: now },
    });
    sent++;
  }

  return { candidates: leads.length, sent };
}
