"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { computeTotals } from "@/lib/invoice-calc";
import { formatMoney } from "@/lib/format";
import { INVOICE_STATUS_LABELS } from "@/lib/invoice-status";
import { saveInvoice, deleteInvoice } from "../actions";

type Line = { description: string; quantity: number; unitPrice: number };

type InvoiceData = {
  id: string;
  status: string;
  issuedAt: string;
  billingName: string;
  billingAddress: string;
  billingEmail: string;
  vatRate: number;
  notes: string;
  customerId: string;
  customerName: string;
  lines: Line[];
};

export function InvoiceEditor({ invoice }: { invoice: InvoiceData }) {
  const router = useRouter();
  const [status, setStatus] = useState(invoice.status);
  const [issuedAt, setIssuedAt] = useState(invoice.issuedAt);
  const [billingName, setBillingName] = useState(invoice.billingName);
  const [billingAddress, setBillingAddress] = useState(invoice.billingAddress);
  const [billingEmail, setBillingEmail] = useState(invoice.billingEmail);
  const [vatRate, setVatRate] = useState(invoice.vatRate);
  const [notes, setNotes] = useState(invoice.notes);
  const [lines, setLines] = useState<Line[]>(
    invoice.lines.length ? invoice.lines : [{ description: "", quantity: 1, unitPrice: 0 }],
  );

  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  const totals = computeTotals(lines, vatRate);

  function updateLine(i: number, patch: Partial<Line>) {
    setLines((prev) => prev.map((l, idx) => (idx === i ? { ...l, ...patch } : l)));
    setSaved(false);
  }
  function addLine() {
    setLines((prev) => [...prev, { description: "", quantity: 1, unitPrice: 0 }]);
  }
  function removeLine(i: number) {
    setLines((prev) => prev.filter((_, idx) => idx !== i));
  }

  function save() {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const res = await saveInvoice({
        id: invoice.id,
        status: status as "DRAFT" | "ISSUED" | "PAID" | "CANCELLED",
        issuedAt,
        billingName,
        billingAddress,
        billingEmail,
        vatRate,
        notes,
        lines,
      });
      if (res.ok) {
        setSaved(true);
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  }

  function remove() {
    if (!confirm("Supprimer définitivement cette facture ?")) return;
    startTransition(async () => {
      await deleteInvoice(invoice.id);
      router.push("/admin/factures");
    });
  }

  return (
    <div className="space-y-6">
      {/* Entête : statut / date / TVA */}
      <div className="bg-card rounded-2xl shadow-sm p-6 grid sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">Statut</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            {Object.entries(INVOICE_STATUS_LABELS).map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Date d&apos;émission</label>
          <input
            type="date"
            value={issuedAt}
            onChange={(e) => setIssuedAt(e.target.value)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">TVA (%)</label>
          <input
            type="number"
            min={0}
            max={100}
            step={0.1}
            value={vatRate}
            onChange={(e) => setVatRate(parseFloat(e.target.value) || 0)}
            className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Facturé à */}
      <div className="bg-card rounded-2xl shadow-sm p-6">
        <h2 className="font-semibold mb-3">Facturé à</h2>
        <div className="grid sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium mb-1">Nom / Société</label>
            <input
              value={billingName}
              onChange={(e) => setBillingName(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              value={billingEmail}
              onChange={(e) => setBillingEmail(e.target.value)}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-sm font-medium mb-1">Adresse</label>
            <textarea
              value={billingAddress}
              onChange={(e) => setBillingAddress(e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
        </div>
      </div>

      {/* Lignes */}
      <div className="bg-card rounded-2xl shadow-sm p-6">
        <h2 className="font-semibold mb-3">Prestations facturées</h2>
        <div className="space-y-2">
          <div className="hidden sm:grid grid-cols-12 gap-2 text-xs text-muted px-1">
            <span className="col-span-6">Description</span>
            <span className="col-span-2 text-right">Qté</span>
            <span className="col-span-2 text-right">Prix unitaire</span>
            <span className="col-span-2 text-right">Total</span>
          </div>
          {lines.map((l, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 items-center">
              <input
                value={l.description}
                onChange={(e) => updateLine(i, { description: e.target.value })}
                placeholder="Description"
                className="col-span-12 sm:col-span-6 rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
              <input
                type="number"
                step="0.5"
                value={l.quantity}
                onChange={(e) =>
                  updateLine(i, { quantity: parseFloat(e.target.value) || 0 })
                }
                className="col-span-3 sm:col-span-2 rounded-lg border border-border bg-background px-2 py-2 text-sm text-right"
              />
              <input
                type="number"
                step="0.01"
                value={l.unitPrice}
                onChange={(e) =>
                  updateLine(i, { unitPrice: parseFloat(e.target.value) || 0 })
                }
                className="col-span-4 sm:col-span-2 rounded-lg border border-border bg-background px-2 py-2 text-sm text-right"
              />
              <div className="col-span-4 sm:col-span-2 text-right text-sm font-medium pr-1">
                {formatMoney((l.quantity || 0) * (l.unitPrice || 0))}
              </div>
              <button
                onClick={() => removeLine(i)}
                className="col-span-1 text-muted hover:text-danger text-lg leading-none"
                title="Supprimer la ligne"
                type="button"
              >
                ×
              </button>
            </div>
          ))}
        </div>
        <button
          onClick={addLine}
          type="button"
          className="mt-3 text-sm font-medium text-primary hover:text-accent"
        >
          + Ajouter une ligne
        </button>

        {/* Totaux */}
        <div className="mt-6 ml-auto max-w-xs space-y-1 text-sm">
          <div className="flex justify-between">
            <span className="text-muted">Sous-total</span>
            <span className="font-medium">{formatMoney(totals.subtotal)}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-muted">TVA ({vatRate}%)</span>
            <span className="font-medium">{formatMoney(totals.vatAmount)}</span>
          </div>
          <div className="flex justify-between border-t border-border pt-1 text-base font-bold">
            <span>Total</span>
            <span>{formatMoney(totals.total)}</span>
          </div>
        </div>
      </div>

      {/* Notes */}
      <div className="bg-card rounded-2xl shadow-sm p-6">
        <label className="block text-sm font-medium mb-1">
          Notes / mentions (bas de facture)
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={2}
          placeholder="Ex. TVA non applicable, art. 293 B du CGI — Paiement à réception."
          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
        />
      </div>

      {error && (
        <p className="text-sm text-danger bg-danger/10 rounded-lg px-3 py-2">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between">
        <button
          onClick={remove}
          type="button"
          disabled={pending}
          className="text-sm text-danger hover:underline"
        >
          Supprimer la facture
        </button>
        <div className="flex items-center gap-3">
          {saved && <span className="text-sm text-success">Enregistré ✓</span>}
          <button
            onClick={save}
            disabled={pending}
            className="rounded-full bg-primary text-primary-fg font-semibold px-7 py-2.5 text-sm hover:opacity-90 disabled:opacity-60"
          >
            {pending ? "Enregistrement…" : "Enregistrer"}
          </button>
        </div>
      </div>
    </div>
  );
}
