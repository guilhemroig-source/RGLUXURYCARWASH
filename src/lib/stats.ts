import { db } from "@/lib/db";
import { BookingStatus, InvoiceStatus } from "@/generated/prisma/enums";

const MONTH_LABELS = [
  "janv.", "févr.", "mars", "avr.", "mai", "juin",
  "juil.", "août", "sept.", "oct.", "nov.", "déc.",
];

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export type DashboardStats = Awaited<ReturnType<typeof getDashboardStats>>;

export async function getDashboardStats() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const [bookings, invoices, totalClients, newClientsThisMonth] =
    await Promise.all([
      db.booking.findMany({
        include: { service: true, category: true, customer: true },
      }),
      db.invoice.findMany({ select: { total: true, status: true } }),
      db.customer.count(),
      db.customer.count({ where: { createdAt: { gte: monthStart } } }),
    ]);

  const done = bookings.filter((b) => b.status === BookingStatus.DONE);

  // --- KPIs ---
  const revenueThisMonth = done
    .filter((b) => b.startAt >= monthStart)
    .reduce((s, b) => s + b.price, 0);

  const revenueForecast = bookings
    .filter(
      (b) =>
        b.startAt >= now &&
        (b.status === BookingStatus.CONFIRMED ||
          b.status === BookingStatus.PENDING),
    )
    .reduce((s, b) => s + b.price, 0);

  const bookingsThisMonth = bookings.filter(
    (b) => b.startAt >= monthStart,
  ).length;

  const avgTicket = done.length
    ? done.reduce((s, b) => s + b.price, 0) / done.length
    : 0;

  const finishedStatuses: BookingStatus[] = [
    BookingStatus.DONE,
    BookingStatus.NO_SHOW,
    BookingStatus.CANCELLED,
  ];
  const finished = bookings.filter((b) => finishedStatuses.includes(b.status));
  const noShowCount = bookings.filter(
    (b) => b.status === BookingStatus.NO_SHOW,
  ).length;
  const noShowRate = finished.length
    ? (noShowCount / finished.length) * 100
    : 0;

  // --- CA par mois (6 derniers mois) : réalisé vs prévisionnel ---
  const months: { key: string; label: string; done: number; forecast: number }[] =
    [];
  for (let i = 0; i < 6; i++) {
    const d = new Date(sixMonthsAgo.getFullYear(), sixMonthsAgo.getMonth() + i, 1);
    months.push({
      key: monthKey(d),
      label: MONTH_LABELS[d.getMonth()],
      done: 0,
      forecast: 0,
    });
  }
  const monthIndex = new Map(months.map((m, i) => [m.key, i]));
  for (const b of bookings) {
    const idx = monthIndex.get(monthKey(b.startAt));
    if (idx === undefined) continue;
    if (b.status === BookingStatus.DONE) months[idx].done += b.price;
    else if (
      b.status === BookingStatus.CONFIRMED ||
      b.status === BookingStatus.PENDING
    )
      months[idx].forecast += b.price;
  }

  // --- Répartition par prestation (réalisé + à venir, hors annulés) ---
  const active = bookings.filter(
    (b) => b.status !== BookingStatus.CANCELLED,
  );
  const byServiceMap = new Map<string, { count: number; revenue: number }>();
  for (const b of active) {
    const cur = byServiceMap.get(b.service.name) ?? { count: 0, revenue: 0 };
    cur.count += 1;
    cur.revenue += b.price;
    byServiceMap.set(b.service.name, cur);
  }
  const byService = [...byServiceMap.entries()]
    .map(([name, v]) => ({ name, ...v }))
    .sort((a, b) => b.revenue - a.revenue);

  // --- Répartition par catégorie de véhicule ---
  const byCategoryMap = new Map<string, number>();
  for (const b of active) {
    byCategoryMap.set(
      b.category.label,
      (byCategoryMap.get(b.category.label) ?? 0) + 1,
    );
  }
  const byCategory = [...byCategoryMap.entries()].map(([label, count]) => ({
    label,
    count,
  }));

  // --- Répartition par statut ---
  const statusOrder = [
    BookingStatus.CONFIRMED,
    BookingStatus.PENDING,
    BookingStatus.DONE,
    BookingStatus.NO_SHOW,
    BookingStatus.CANCELLED,
  ];
  const statusBreakdown = statusOrder.map((status) => ({
    status,
    count: bookings.filter((b) => b.status === status).length,
  }));

  // --- Charge des 7 prochains jours ---
  const upcoming7: { label: string; count: number }[] = [];
  const dayLabels = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
  for (let i = 0; i < 7; i++) {
    const d = new Date(
      todayStart.getFullYear(),
      todayStart.getMonth(),
      todayStart.getDate() + i,
    );
    const next = new Date(d.getTime() + 24 * 60 * 60 * 1000);
    const count = bookings.filter(
      (b) =>
        b.startAt >= d &&
        b.startAt < next &&
        (b.status === BookingStatus.CONFIRMED ||
          b.status === BookingStatus.PENDING),
    ).length;
    upcoming7.push({
      label: i === 0 ? "Auj." : dayLabels[d.getDay()],
      count,
    });
  }

  // --- Top clients (CA réalisé) ---
  const clientMap = new Map<string, { name: string; revenue: number; visits: number }>();
  for (const b of done) {
    const name = `${b.customer.firstName} ${b.customer.lastName ?? ""}`.trim();
    const cur = clientMap.get(b.customerId) ?? { name, revenue: 0, visits: 0 };
    cur.revenue += b.price;
    cur.visits += 1;
    clientMap.set(b.customerId, cur);
  }
  const topClients = [...clientMap.entries()]
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5);

  // --- Factures ---
  const invoicePaid = invoices
    .filter((i) => i.status === InvoiceStatus.PAID)
    .reduce((s, i) => s + i.total, 0);
  const invoiceDue = invoices
    .filter((i) => i.status === InvoiceStatus.ISSUED)
    .reduce((s, i) => s + i.total, 0);

  return {
    kpis: {
      revenueThisMonth,
      revenueForecast,
      bookingsThisMonth,
      newClientsThisMonth,
      avgTicket,
      noShowRate,
      totalClients,
      totalBookings: bookings.length,
    },
    months,
    byService,
    byCategory,
    statusBreakdown,
    upcoming7,
    topClients,
    invoices: { paid: invoicePaid, due: invoiceDue, count: invoices.length },
  };
}
