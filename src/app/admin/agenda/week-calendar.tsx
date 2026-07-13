import Link from "next/link";
import { formatTime } from "@/lib/format";
import { StatusSelect } from "@/components/booking-status";

const START_H = 7;
const END_H = 19;
const HOUR_PX = 56;
const DAY_LABELS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];

const STATUS_STYLE: Record<string, { bg: string; border: string; text: string }> = {
  CONFIRMED: { bg: "#e8f1f9", border: "#2a78b7", text: "#1f5e92" },
  PENDING: { bg: "#fdf3e0", border: "#e0a818", text: "#9a6f00" },
  DONE: { bg: "#e7f4ed", border: "#2f8f5b", text: "#1f6b41" },
  NO_SHOW: { bg: "#fbeae8", border: "#c0392b", text: "#9a2c20" },
};

export type CalBooking = {
  id: string;
  startAt: Date;
  durationMin: number;
  status: string;
  serviceName: string;
  customerName: string;
  customerId: string;
  optionsLabel: string | null;
};

export function WeekCalendar({
  weekStart,
  bookings,
}: {
  weekStart: Date;
  bookings: CalBooking[];
}) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });
  const hours = Array.from({ length: END_H - START_H }, (_, i) => START_H + i);
  const gridHeight = (END_H - START_H) * HOUR_PX;

  const today = new Date();
  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  // Regroupe les RDV par index de jour (0..6)
  const byDay: CalBooking[][] = Array.from({ length: 7 }, () => []);
  for (const b of bookings) {
    const idx = days.findIndex((d) => isSameDay(d, b.startAt));
    if (idx >= 0) byDay[idx].push(b);
  }

  return (
    <div className="bg-card rounded-2xl shadow-sm overflow-x-auto">
      <div className="min-w-[760px]">
        {/* En-tête des jours */}
        <div className="grid" style={{ gridTemplateColumns: "56px repeat(7, 1fr)" }}>
          <div className="border-b border-border" />
          {days.map((d, i) => {
            const todayCol = isSameDay(d, today);
            return (
              <div
                key={i}
                className={`border-b border-l border-border py-2 text-center ${
                  todayCol ? "bg-accent-soft" : ""
                }`}
              >
                <div className="text-xs text-muted uppercase">{DAY_LABELS[i]}</div>
                <div
                  className={`text-lg font-bold ${todayCol ? "text-accent" : ""}`}
                >
                  {d.getDate()}
                </div>
              </div>
            );
          })}
        </div>

        {/* Grille horaire */}
        <div
          className="grid relative"
          style={{ gridTemplateColumns: "56px repeat(7, 1fr)" }}
        >
          {/* Colonne des heures */}
          <div className="relative" style={{ height: gridHeight }}>
            {hours.map((h, i) => (
              <div
                key={h}
                className="absolute right-2 text-xs text-muted"
                style={{ top: i * HOUR_PX - 6 }}
              >
                {h}h
              </div>
            ))}
          </div>

          {/* Colonnes des jours */}
          {days.map((d, di) => (
            <div
              key={di}
              className="relative border-l border-border"
              style={{ height: gridHeight }}
            >
              {/* lignes des heures */}
              {hours.map((h, i) => (
                <div
                  key={h}
                  className="absolute inset-x-0 border-b border-border/50"
                  style={{ top: i * HOUR_PX, height: HOUR_PX }}
                />
              ))}

              {/* blocs RDV */}
              {byDay[di].map((b) => {
                const mins =
                  (b.startAt.getHours() - START_H) * 60 + b.startAt.getMinutes();
                const top = (mins / 60) * HOUR_PX;
                const height = Math.max((b.durationMin / 60) * HOUR_PX - 2, 24);
                const s = STATUS_STYLE[b.status] ?? STATUS_STYLE.CONFIRMED;
                return (
                  <div
                    key={b.id}
                    className="absolute left-1 right-1 rounded-md px-1.5 py-1 overflow-hidden text-[11px] leading-tight flex flex-col gap-0.5"
                    style={{
                      top,
                      height,
                      background: s.bg,
                      borderLeft: `3px solid ${s.border}`,
                      color: s.text,
                    }}
                    title={`${formatTime(b.startAt)} · ${b.serviceName} · ${b.customerName}`}
                  >
                    <Link
                      href={`/admin/clients/${b.customerId}`}
                      className="block hover:underline"
                    >
                      <span className="font-semibold">
                        {formatTime(b.startAt)} {b.serviceName}
                      </span>
                      <span className="block truncate opacity-80">
                        {b.customerName}
                      </span>
                      {b.optionsLabel && (
                        <span className="block truncate opacity-70 italic">
                          + {b.optionsLabel}
                        </span>
                      )}
                    </Link>
                    <div className="mt-auto">
                      <StatusSelect bookingId={b.id} status={b.status} />
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
