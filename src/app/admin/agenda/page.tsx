import Link from "next/link";
import { db } from "@/lib/db";
import { formatPrice, formatTime } from "@/lib/format";
import { StatusBadge, StatusSelect } from "@/components/booking-status";
import { BookingStatus } from "@/generated/prisma/enums";
import { WeekCalendar, type CalBooking } from "./week-calendar";

export const metadata = { title: "Agenda — Admin" };

function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}
function mondayOf(d: Date): Date {
  const s = startOfDay(d);
  const offset = (s.getDay() + 6) % 7; // 0 = lundi
  s.setDate(s.getDate() - offset);
  return s;
}
function addDays(d: Date, n: number): Date {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
}
function ymd(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate(),
  ).padStart(2, "0")}`;
}
function parseYmd(s?: string): Date | null {
  if (!s) return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3]);
}

const MONTHS = [
  "janvier", "février", "mars", "avril", "mai", "juin",
  "juillet", "août", "septembre", "octobre", "novembre", "décembre",
];

export default async function AdminAgendaPage(props: {
  searchParams: Promise<{ view?: string; date?: string }>;
}) {
  const { view, date } = await props.searchParams;
  const isList = view === "list";

  if (isList) return <ListView />;

  // --- Vue calendrier (semaine) ---
  const weekStart = mondayOf(parseYmd(date) ?? new Date());
  const weekEnd = addDays(weekStart, 7);

  const raw = await db.booking.findMany({
    where: {
      startAt: { gte: weekStart, lt: weekEnd },
      status: {
        in: [
          BookingStatus.PENDING,
          BookingStatus.CONFIRMED,
          BookingStatus.DONE,
          BookingStatus.NO_SHOW,
        ],
      },
    },
    include: { service: true, customer: true, options: true },
  });
  const bookings: CalBooking[] = raw.map((b) => ({
    id: b.id,
    startAt: b.startAt,
    durationMin: b.durationMin,
    status: b.status,
    serviceName: b.service.name,
    customerName: `${b.customer.firstName} ${b.customer.lastName ?? ""}`.trim(),
    customerId: b.customerId,
    optionsLabel:
      b.options.length > 0
        ? b.options
            .map((o) => `${o.name}${o.quantity > 1 ? ` ×${o.quantity}` : ""}`)
            .join(", ")
        : null,
  }));

  const lastDay = addDays(weekStart, 6);
  const sameMonth = weekStart.getMonth() === lastDay.getMonth();
  const rangeLabel = sameMonth
    ? `${weekStart.getDate()} – ${lastDay.getDate()} ${MONTHS[lastDay.getMonth()]} ${lastDay.getFullYear()}`
    : `${weekStart.getDate()} ${MONTHS[weekStart.getMonth()]} – ${lastDay.getDate()} ${MONTHS[lastDay.getMonth()]} ${lastDay.getFullYear()}`;

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <h1 className="text-2xl font-bold">Agenda</h1>
        <div className="flex items-center gap-2">
          <ViewToggle active="calendar" />
          <Link
            href="/admin/nouveau"
            className="rounded-full bg-primary text-primary-fg font-semibold px-4 py-2 text-sm hover:opacity-90"
          >
            + Nouveau RDV
          </Link>
        </div>
      </div>

      {/* Navigation semaine */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-1">
          <Link
            href={`/admin/agenda?date=${ymd(addDays(weekStart, -7))}`}
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-border bg-card hover:border-accent"
            aria-label="Semaine précédente"
          >
            ‹
          </Link>
          <Link
            href="/admin/agenda"
            className="px-3 h-8 flex items-center rounded-lg border border-border bg-card text-sm font-medium hover:border-accent"
          >
            Aujourd&apos;hui
          </Link>
          <Link
            href={`/admin/agenda?date=${ymd(addDays(weekStart, 7))}`}
            className="w-8 h-8 flex items-center justify-center rounded-lg border border-border bg-card hover:border-accent"
            aria-label="Semaine suivante"
          >
            ›
          </Link>
        </div>
        <div className="text-sm font-medium capitalize">{rangeLabel}</div>
      </div>

      <WeekCalendar weekStart={weekStart} bookings={bookings} />

      <p className="text-xs text-muted mt-3">
        Cliquez sur un rendez-vous pour ouvrir la fiche client. Couleurs : bleu =
        confirmé, orange = à confirmer, vert = réalisé, rouge = absent.
      </p>
    </div>
  );
}

function ViewToggle({ active }: { active: "calendar" | "list" }) {
  return (
    <div className="inline-flex rounded-full border border-border bg-card p-0.5 text-sm">
      <Link
        href="/admin/agenda"
        className={`px-3 py-1.5 rounded-full ${
          active === "calendar" ? "bg-primary text-primary-fg" : "text-muted"
        }`}
      >
        Calendrier
      </Link>
      <Link
        href="/admin/agenda?view=list"
        className={`px-3 py-1.5 rounded-full ${
          active === "list" ? "bg-primary text-primary-fg" : "text-muted"
        }`}
      >
        Liste
      </Link>
    </div>
  );
}

// --- Vue liste (RDV à venir) ---
async function ListView() {
  const today = startOfDay(new Date());
  const endOfToday = addDays(today, 1);

  const upcoming = await db.booking.findMany({
    where: {
      startAt: { gte: today },
      status: { in: [BookingStatus.PENDING, BookingStatus.CONFIRMED] },
    },
    orderBy: { startAt: "asc" },
    include: { service: true, category: true, customer: true, vehicle: true, options: true },
  });

  const todayCount = upcoming.filter((b) => b.startAt < endOfToday).length;
  const revenue = upcoming.reduce((sum, b) => sum + b.price, 0);

  const groups = new Map<string, typeof upcoming>();
  for (const b of upcoming) {
    const key = b.startAt.toLocaleDateString("fr-FR", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(b);
  }

  return (
    <div>
      <div className="flex items-center justify-between flex-wrap gap-3 mb-6">
        <h1 className="text-2xl font-bold">Agenda</h1>
        <div className="flex items-center gap-2">
          <ViewToggle active="list" />
          <Link
            href="/admin/nouveau"
            className="rounded-full bg-primary text-primary-fg font-semibold px-4 py-2 text-sm hover:opacity-90"
          >
            + Nouveau RDV
          </Link>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-8">
        <Stat label="RDV aujourd'hui" value={String(todayCount)} />
        <Stat label="RDV à venir" value={String(upcoming.length)} />
        <Stat label="CA prévisionnel" value={formatPrice(revenue)} />
      </div>

      {upcoming.length === 0 ? (
        <div className="bg-card rounded-2xl p-10 text-center text-muted">
          Aucun rendez-vous à venir.
        </div>
      ) : (
        <div className="space-y-6">
          {[...groups.entries()].map(([day, items]) => (
            <div key={day}>
              <h2 className="text-sm font-semibold text-muted uppercase tracking-wide mb-2 capitalize">
                {day}
              </h2>
              <div className="bg-card rounded-2xl shadow-sm divide-y divide-border">
                {items.map((b) => (
                  <div key={b.id} className="flex flex-wrap items-center gap-4 px-4 py-3">
                    <div className="w-14 font-bold text-accent">
                      {formatTime(b.startAt)}
                    </div>
                    <div className="flex-1 min-w-[180px]">
                      <div className="font-semibold">{b.service.name}</div>
                      <div className="text-sm text-muted">
                        {b.category.label}
                        {b.vehicle?.makeModel ? ` · ${b.vehicle.makeModel}` : ""}
                      </div>
                      {b.options.length > 0 && (
                        <div className="text-xs text-accent mt-0.5">
                          +{" "}
                          {b.options
                            .map((o) => `${o.name}${o.quantity > 1 ? ` ×${o.quantity}` : ""}`)
                            .join(", ")}
                        </div>
                      )}
                    </div>
                    <div className="min-w-[160px]">
                      <Link
                        href={`/admin/clients/${b.customerId}`}
                        className="font-medium hover:text-accent"
                      >
                        {b.customer.firstName} {b.customer.lastName ?? ""}
                      </Link>
                      <div className="text-sm text-muted">{b.customer.phone}</div>
                    </div>
                    <div className="w-16 font-semibold text-right">
                      {formatPrice(b.price)}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={b.status} />
                      <StatusSelect bookingId={b.id} status={b.status} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-card rounded-2xl shadow-sm p-5">
      <div className="text-sm text-muted">{label}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
    </div>
  );
}
