import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getMemberCustomerId } from "@/lib/member";
import { formatPrice, formatDateTime } from "@/lib/format";
import { StatusBadge } from "@/components/booking-status";
import { LoyaltyCard } from "@/components/loyalty-card";
import {
  INVOICE_STATUS_LABELS,
  INVOICE_STATUS_STYLES,
} from "@/lib/invoice-status";
import { BookingStatus } from "@/generated/prisma/enums";
import { memberLogout } from "../actions";

export const metadata = { title: "Mes rendez-vous — RG Luxury Car Wash" };

export default async function MemberHomePage() {
  const cid = await getMemberCustomerId();
  if (!cid) redirect("/espace");

  const customer = await db.customer.findUnique({
    where: { id: cid },
    include: {
      bookings: {
        orderBy: { startAt: "desc" },
        include: { service: true, category: true, options: true },
      },
      invoices: { orderBy: { createdAt: "desc" } },
      vouchers: { where: { status: "ACTIVE" }, orderBy: { createdAt: "desc" } },
    },
  });
  if (!customer) {
    // Session valide mais client supprimé
    redirect("/espace");
  }

  const now = new Date();
  const upcoming = customer.bookings.filter(
    (b) =>
      b.startAt >= now &&
      (b.status === BookingStatus.CONFIRMED ||
        b.status === BookingStatus.PENDING),
  );
  const past = customer.bookings.filter((b) => !upcoming.includes(b));

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">
            Bonjour {customer.firstName} 👋
          </h1>
          <p className="text-muted text-sm">Bienvenue dans votre espace membre.</p>
        </div>
        <form action={memberLogout}>
          <button className="text-sm text-muted hover:text-foreground">
            Déconnexion
          </button>
        </form>
      </div>

      <div className="mb-6">
        <LoyaltyCard points={customer.loyaltyPoints} />
      </div>

      {customer.vouchers.length > 0 && (
        <div className="mb-6">
          <h2 className="font-semibold mb-2">Vos bons</h2>
          <div className="bg-card rounded-2xl shadow-sm divide-y divide-border">
            {customer.vouchers.map((v) => (
              <div key={v.id} className="flex items-center gap-3 px-4 py-3">
                <span className="font-mono font-bold text-accent">{v.code}</span>
                <span className="flex-1 text-sm">{v.label}</span>
                {v.expiresAt && (
                  <span className="text-xs text-muted">
                    exp. {v.expiresAt.toLocaleDateString("fr-FR")}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex items-center justify-between mb-2">
        <h2 className="font-semibold">Prochains rendez-vous</h2>
        <Link
          href="/reservation"
          className="text-sm font-medium text-accent hover:underline"
        >
          + Réserver
        </Link>
      </div>
      {upcoming.length === 0 ? (
        <p className="text-muted text-sm mb-6">Aucun rendez-vous à venir.</p>
      ) : (
        <div className="bg-card rounded-2xl shadow-sm divide-y divide-border mb-6">
          {upcoming.map((b) => (
            <BookingRow key={b.id} b={b} />
          ))}
        </div>
      )}

      <h2 className="font-semibold mb-2">Historique</h2>
      {past.length === 0 ? (
        <p className="text-muted text-sm mb-6">Aucun rendez-vous passé.</p>
      ) : (
        <div className="bg-card rounded-2xl shadow-sm divide-y divide-border mb-6">
          {past.map((b) => (
            <BookingRow key={b.id} b={b} />
          ))}
        </div>
      )}

      <h2 className="font-semibold mb-2">Mes factures</h2>
      {customer.invoices.length === 0 ? (
        <p className="text-muted text-sm">Aucune facture disponible.</p>
      ) : (
        <div className="bg-card rounded-2xl shadow-sm divide-y divide-border">
          {customer.invoices.map((inv) => (
            <Link
              key={inv.id}
              href={`/espace/factures/${inv.id}`}
              className="flex items-center justify-between px-4 py-3 hover:bg-muted-bg transition"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono font-semibold">{inv.number}</span>
                <span className="text-sm text-muted">
                  {inv.issuedAt.toLocaleDateString("fr-FR")}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold">{formatPrice(inv.total)}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${INVOICE_STATUS_STYLES[inv.status]}`}
                >
                  {INVOICE_STATUS_LABELS[inv.status]}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function BookingRow({
  b,
}: {
  b: {
    id: string;
    startAt: Date;
    status: string;
    price: number;
    service: { name: string };
    category: { label: string };
    options: { name: string; quantity: number }[];
  };
}) {
  return (
    <div className="flex items-center justify-between px-4 py-3">
      <div>
        <div className="font-medium">{b.service.name}</div>
        <div className="text-sm text-muted">
          {formatDateTime(b.startAt)} · {b.category.label}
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
      <div className="flex items-center gap-3">
        <StatusBadge status={b.status} />
        <span className="font-semibold w-16 text-right">
          {formatPrice(b.price)}
        </span>
      </div>
    </div>
  );
}
