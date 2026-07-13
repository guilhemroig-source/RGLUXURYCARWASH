import Link from "next/link";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/format";
import {
  INVOICE_STATUS_LABELS,
  INVOICE_STATUS_STYLES,
} from "@/lib/invoice-status";

export const metadata = { title: "Factures — Admin" };

export default async function InvoicesPage() {
  const invoices = await db.invoice.findMany({
    orderBy: { createdAt: "desc" },
    include: { customer: true },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Factures ({invoices.length})</h1>

      {invoices.length === 0 ? (
        <div className="bg-card rounded-2xl p-10 text-center text-muted">
          Aucune facture. Créez-en une depuis une fiche client ou un rendez-vous.
        </div>
      ) : (
        <div className="bg-card rounded-2xl shadow-sm divide-y divide-border">
          {invoices.map((inv) => (
            <Link
              key={inv.id}
              href={`/admin/factures/${inv.id}`}
              className="flex items-center justify-between px-4 py-3 hover:bg-muted-bg transition"
            >
              <div className="flex items-center gap-4">
                <span className="font-mono font-semibold">{inv.number}</span>
                <span className="text-sm text-muted">
                  {inv.issuedAt.toLocaleDateString("fr-FR")}
                </span>
              </div>
              <div className="flex-1 px-4 truncate">{inv.billingName}</div>
              <div className="flex items-center gap-4">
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
    </div>
  );
}
