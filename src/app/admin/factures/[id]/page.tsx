import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { InvoiceEditor } from "./invoice-editor";

export const metadata = { title: "Facture — Admin" };

export default async function InvoiceEditPage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;

  const invoice = await db.invoice.findUnique({
    where: { id },
    include: {
      customer: true,
      lines: { orderBy: { sortKey: "asc" } },
    },
  });

  if (!invoice) notFound();

  // YYYY-MM-DD pour l'input date
  const issuedAtStr = invoice.issuedAt.toISOString().slice(0, 10);

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between">
        <Link
          href="/admin/factures"
          className="text-sm text-muted hover:text-foreground"
        >
          ← Factures
        </Link>
        <Link
          href={`/admin/factures/${invoice.id}/print`}
          className="text-sm font-medium text-primary hover:text-accent"
        >
          Aperçu / Imprimer ↗
        </Link>
      </div>

      <h1 className="text-2xl font-bold mt-2 mb-6">
        Facture{" "}
        <span className="font-mono">{invoice.number}</span>
      </h1>

      <InvoiceEditor
        invoice={{
          id: invoice.id,
          status: invoice.status,
          issuedAt: issuedAtStr,
          billingName: invoice.billingName,
          billingAddress: invoice.billingAddress ?? "",
          billingEmail: invoice.billingEmail ?? "",
          vatRate: invoice.vatRate,
          notes: invoice.notes ?? "",
          customerId: invoice.customerId,
          customerName: `${invoice.customer.firstName} ${invoice.customer.lastName ?? ""}`.trim(),
          lines: invoice.lines.map((l) => ({
            description: l.description,
            quantity: l.quantity,
            unitPrice: l.unitPrice,
          })),
        }}
      />
    </div>
  );
}
