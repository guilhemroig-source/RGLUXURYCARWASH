import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { formatPrice, formatDateTime } from "@/lib/format";
import { StatusBadge } from "@/components/booking-status";
import { BUSINESS } from "@/lib/business";
import { formatMoney } from "@/lib/format";
import {
  INVOICE_STATUS_LABELS,
  INVOICE_STATUS_STYLES,
} from "@/lib/invoice-status";
import { BookingStatus } from "@/generated/prisma/enums";
import { LoyaltyCard } from "@/components/loyalty-card";
import { VoucherStatusBadge, VoucherToggle } from "@/components/voucher-badge";
import {
  BookingInvoiceButton,
  NewInvoiceButton,
} from "./invoice-actions";

export default async function ClientDetailPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;

  const customer = await db.customer.findUnique({
    where: { id },
    include: {
      vehicles: { include: { category: true } },
      bookings: {
        orderBy: { startAt: "desc" },
        include: {
          service: true,
          category: true,
          invoice: { select: { id: true } },
          options: true,
        },
      },
      invoices: { orderBy: { createdAt: "desc" } },
      vouchers: { orderBy: { createdAt: "desc" } },
    },
  });

  if (!customer) notFound();

  const spent = customer.bookings
    .filter((b) => b.status === BookingStatus.DONE)
    .reduce((s, b) => s + b.price, 0);

  return (
    <div className="max-w-3xl">
      <Link href="/admin/clients" className="text-sm text-muted hover:text-foreground">
        ← Clients
      </Link>

      <div className="flex items-center justify-between mt-2 mb-6">
        <div>
          <h1 className="text-2xl font-bold">
            {customer.firstName} {customer.lastName ?? ""}
          </h1>
          <p className="text-muted">
            <a href={`tel:${customer.phone}`} className="hover:text-accent">
              {customer.phone}
            </a>
            {customer.email ? ` · ${customer.email}` : ""}
          </p>
        </div>
        <div className="text-right">
          <div className="text-sm text-muted">Total dépensé</div>
          <div className="text-xl font-bold">{formatPrice(spent)}</div>
        </div>
      </div>

      {customer.notes && (
        <div className="bg-card rounded-2xl shadow-sm p-4 mb-6 text-sm">
          <span className="text-muted">Notes : </span>
          {customer.notes}
        </div>
      )}

      {/* Fidélité */}
      <div className="mb-6">
        <LoyaltyCard points={customer.loyaltyPoints} />
      </div>

      {/* Bons du client */}
      {customer.vouchers.length > 0 && (
        <div className="mb-6">
          <h2 className="font-semibold mb-2">Bons &amp; récompenses</h2>
          <div className="bg-card rounded-2xl shadow-sm divide-y divide-border">
            {customer.vouchers.map((v) => (
              <div key={v.id} className="flex items-center gap-3 px-4 py-3">
                <span className="font-mono font-bold text-accent w-28">
                  {v.code}
                </span>
                <span className="flex-1 text-sm">{v.label}</span>
                <VoucherStatusBadge status={v.status} />
                <VoucherToggle id={v.id} status={v.status} />
              </div>
            ))}
          </div>
        </div>
      )}

      <h2 className="font-semibold mb-2">Historique des rendez-vous</h2>
      {customer.bookings.length === 0 ? (
        <p className="text-muted text-sm">Aucun rendez-vous.</p>
      ) : (
        <div className="bg-card rounded-2xl shadow-sm divide-y divide-border">
          {customer.bookings.map((b) => (
            <div key={b.id} className="flex items-center justify-between px-4 py-3">
              <div>
                <div className="font-medium">{b.service.name}</div>
                <div className="text-sm text-muted">
                  {formatDateTime(b.startAt)} · {b.category.label}
                </div>
                {b.options.length > 0 && (
                  <div className="text-xs text-accent mt-0.5">
                    +{" "}
                    {b.options
                      .map(
                        (o) =>
                          `${o.name}${o.quantity > 1 ? ` ×${o.quantity}` : ""}`,
                      )
                      .join(", ")}
                  </div>
                )}
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={b.status} />
                <span className="font-semibold w-16 text-right">
                  {formatPrice(b.price)}
                </span>
                <BookingInvoiceButton
                  bookingId={b.id}
                  invoiceId={b.invoice?.id ?? null}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Factures */}
      <div className="flex items-center justify-between mt-8 mb-2">
        <h2 className="font-semibold">Factures</h2>
        <NewInvoiceButton customerId={customer.id} />
      </div>
      {customer.invoices.length === 0 ? (
        <p className="text-muted text-sm">Aucune facture.</p>
      ) : (
        <div className="bg-card rounded-2xl shadow-sm divide-y divide-border">
          {customer.invoices.map((inv) => (
            <Link
              key={inv.id}
              href={`/admin/factures/${inv.id}`}
              className="flex items-center justify-between px-4 py-3 hover:bg-muted-bg transition"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono font-semibold">{inv.number}</span>
                <span className="text-sm text-muted">
                  {inv.issuedAt.toLocaleDateString("fr-FR")}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-semibold">{formatMoney(inv.total)}</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    INVOICE_STATUS_STYLES[inv.status]
                  }`}
                >
                  {INVOICE_STATUS_LABELS[inv.status]}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <p className="text-xs text-muted mt-6">
        Client de {BUSINESS.name} depuis le{" "}
        {customer.createdAt.toLocaleDateString("fr-FR")}.
      </p>
    </div>
  );
}
