import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getMemberCustomerId } from "@/lib/member";
import { formatMoney } from "@/lib/format";
import { INVOICE_STATUS_LABELS } from "@/lib/invoice-status";
import { BUSINESS } from "@/lib/business";
import { Logo } from "@/components/logo";
import { PrintButton } from "@/app/admin/factures/[id]/print/print-button";

export const metadata = { title: "Facture — Espace membre" };

export default async function MemberInvoicePage(props: {
  params: Promise<{ id: string }>;
}) {
  const cid = await getMemberCustomerId();
  if (!cid) redirect("/espace");

  const { id } = await props.params;
  const invoice = await db.invoice.findUnique({
    where: { id },
    include: { lines: { orderBy: { sortKey: "asc" } } },
  });

  // Accès réservé au propriétaire de la facture
  if (!invoice || invoice.customerId !== cid) notFound();

  return (
    <div>
      <div className="flex items-center justify-between mb-6 print:hidden">
        <Link
          href="/espace/mes-rendez-vous"
          className="text-sm text-muted hover:text-foreground"
        >
          ← Mes factures
        </Link>
        <PrintButton />
      </div>

      <div className="bg-white text-[#14181f] mx-auto max-w-2xl rounded-2xl shadow-sm print:shadow-none p-10">
        <div className="flex items-start justify-between">
          <div>
            <Logo size={70} />
            <div className="text-sm text-gray-500 mt-2 leading-relaxed">
              {BUSINESS.address}
              <br />
              {BUSINESS.phone}
              <br />
              {BUSINESS.email}
            </div>
          </div>
          <div className="text-right">
            <h1 className="text-2xl font-bold">FACTURE</h1>
            <div className="font-mono text-sm mt-1">{invoice.number}</div>
            <div className="text-sm text-gray-500 mt-1">
              {invoice.issuedAt.toLocaleDateString("fr-FR")}
            </div>
            <div className="text-xs mt-1 text-gray-500">
              {INVOICE_STATUS_LABELS[invoice.status]}
            </div>
          </div>
        </div>

        <div className="mt-8">
          <div className="text-xs uppercase tracking-wide text-gray-400">
            Facturé à
          </div>
          <div className="font-semibold mt-1">{invoice.billingName}</div>
          {invoice.billingAddress && (
            <div className="text-sm text-gray-600 whitespace-pre-line">
              {invoice.billingAddress}
            </div>
          )}
        </div>

        <table className="w-full mt-8 text-sm">
          <thead>
            <tr className="border-b-2 border-gray-200 text-left text-gray-500">
              <th className="py-2 font-medium">Description</th>
              <th className="py-2 font-medium text-right">Qté</th>
              <th className="py-2 font-medium text-right">P.U.</th>
              <th className="py-2 font-medium text-right">Total</th>
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((l) => (
              <tr key={l.id} className="border-b border-gray-100">
                <td className="py-2.5">{l.description}</td>
                <td className="py-2.5 text-right">{l.quantity}</td>
                <td className="py-2.5 text-right">{formatMoney(l.unitPrice)}</td>
                <td className="py-2.5 text-right">
                  {formatMoney(l.quantity * l.unitPrice)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="mt-6 ml-auto max-w-xs space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">Sous-total</span>
            <span>{formatMoney(invoice.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">TVA ({invoice.vatRate}%)</span>
            <span>{formatMoney(invoice.vatAmount)}</span>
          </div>
          <div className="flex justify-between border-t-2 border-gray-200 pt-1 text-base font-bold">
            <span>Total</span>
            <span>{formatMoney(invoice.total)}</span>
          </div>
        </div>

        <div className="mt-10 text-xs text-gray-500 border-t border-gray-100 pt-4 whitespace-pre-line">
          {invoice.notes || "TVA non applicable, art. 293 B du CGI."}
        </div>
      </div>
    </div>
  );
}
