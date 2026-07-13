import { db } from "@/lib/db";
import { BookingStatus } from "@/generated/prisma/enums";

// Pas de temps entre deux débuts de créneau proposés (minutes)
export const SLOT_STEP_MIN = 30;

// Construit une Date locale à partir d'un jour (année/mois/jour) + minutes depuis minuit
function dateAtMinutes(y: number, m: number, d: number, minutes: number): Date {
  return new Date(y, m, d, Math.floor(minutes / 60), minutes % 60, 0, 0);
}

// Parse "YYYY-MM-DD" en composantes locales
function parseDay(dateStr: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!match) return null;
  return { y: +match[1], m: +match[2] - 1, d: +match[3] };
}

type Interval = { start: number; end: number };

function overlaps(a: Interval, b: Interval): boolean {
  return a.start < b.end && b.start < a.end;
}

export type Slot = { time: string; startISO: string };

// Statuts qui « occupent » un créneau (un RDV annulé libère la place)
const BLOCKING_STATUSES: BookingStatus[] = [
  BookingStatus.PENDING,
  BookingStatus.CONFIRMED,
  BookingStatus.DONE,
];

/**
 * Calcule les créneaux disponibles pour un jour et une durée donnés.
 * Prestataire unique → un seul rendez-vous à la fois.
 */
export async function getDayAvailability(
  dateStr: string,
  durationMin: number,
  opts: { excludeBookingId?: string } = {},
): Promise<Slot[]> {
  const day = parseDay(dateStr);
  if (!day) return [];
  const { y, m, d } = day;

  const weekday = new Date(y, m, d).getDay(); // 0=dim ... 6=sam

  const hours = await db.businessHours.findUnique({ where: { weekday } });
  if (!hours || !hours.isOpen) return [];

  const dayStart = new Date(y, m, d, 0, 0, 0, 0);
  const dayEnd = new Date(y, m, d, 23, 59, 59, 999);

  // RDV existants du jour (hors annulés, et hors RDV en cours d'édition)
  const bookings = await db.booking.findMany({
    where: {
      startAt: { gte: dayStart, lte: dayEnd },
      status: { in: BLOCKING_STATUSES },
      ...(opts.excludeBookingId ? { id: { not: opts.excludeBookingId } } : {}),
    },
    select: { startAt: true, endAt: true },
  });

  // Fermetures / congés chevauchant le jour
  const timeOffs = await db.timeOff.findMany({
    where: { startAt: { lte: dayEnd }, endAt: { gte: dayStart } },
    select: { startAt: true, endAt: true },
  });

  const busy: Interval[] = [
    ...bookings.map((b) => ({
      start: b.startAt.getTime(),
      end: b.endAt.getTime(),
    })),
    ...timeOffs.map((t) => ({
      start: t.startAt.getTime(),
      end: t.endAt.getTime(),
    })),
  ];

  const now = Date.now();
  const slots: Slot[] = [];

  for (
    let startMin = hours.openMin;
    startMin + durationMin <= hours.closeMin;
    startMin += SLOT_STEP_MIN
  ) {
    const start = dateAtMinutes(y, m, d, startMin);
    const end = dateAtMinutes(y, m, d, startMin + durationMin);
    const candidate: Interval = { start: start.getTime(), end: end.getTime() };

    // Pas dans le passé
    if (candidate.start <= now) continue;

    // Pas de chevauchement avec un RDV ou un congé
    if (busy.some((b) => overlaps(candidate, b))) continue;

    const hh = String(Math.floor(startMin / 60)).padStart(2, "0");
    const mm = String(startMin % 60).padStart(2, "0");
    slots.push({ time: `${hh}:${mm}`, startISO: start.toISOString() });
  }

  return slots;
}
