"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { auth } from "@/auth";
import {
  computeTotals,
  nextInvoiceNumber,
  type LineInput,
} from "@/lib/invoices";
import { InvoiceStatus } from "@/generated/prisma/enums";

async function ensureAuth() {
  const session = await auth();
  if (!session?.user) throw new Error("Non autorisé");
}

function fullName(c: { firstName: string; lastName: string | null }) {
  return `${c.firstName} ${c.lastName ?? ""}`.trim();
}

/**
 * Crée (ou récupère) la facture liée à une prestation/booking.
 * Retourne l'id de la facture à éditer.
 */
export async function createInvoiceForBooking(
  bookingId: string,
): Promise<{ id: string }> {
  await ensureAuth();

  const existing = await db.invoice.findUnique({ where: { bookingId } });
  if (existing) return { id: existing.id };

  const booking = await db.booking.findUnique({
    where: { id: bookingId },
    include: { customer: true, service: true, category: true, options: true },
  });
  if (!booking) throw new Error("Rendez-vous introuvable");

  // Prix de base = total du RDV - somme des options
  const optionsSum = booking.options.reduce(
    (s, o) => s + o.price * o.quantity,
    0,
  );
  const basePrice = booking.price - optionsSum;

  const lines: LineInput[] = [
    {
      description: `${booking.service.name} — ${booking.category.label}`,
      quantity: 1,
      unitPrice: basePrice,
    },
    ...booking.options.map((o) => ({
      description: o.name,
      quantity: o.quantity,
      unitPrice: o.price,
    })),
  ];
  const totals = computeTotals(lines, 0);
  const number = await nextInvoiceNumber();

  const invoice = await db.invoice.create({
    data: {
      number,
      status: InvoiceStatus.DRAFT,
      customerId: booking.customerId,
      bookingId: booking.id,
      billingName: fullName(booking.customer),
      billingEmail: booking.customer.email,
      vatRate: 0,
      ...totals,
      lines: { create: lines.map((l, i) => ({ ...l, sortKey: i })) },
    },
  });

  revalidatePath("/admin/factures");
  return { id: invoice.id };
}

// Crée une facture vierge pour un client (sans prestation liée)
export async function createBlankInvoice(
  customerId: string,
): Promise<{ id: string }> {
  await ensureAuth();
  const customer = await db.customer.findUnique({ where: { id: customerId } });
  if (!customer) throw new Error("Client introuvable");

  const number = await nextInvoiceNumber();
  const invoice = await db.invoice.create({
    data: {
      number,
      status: InvoiceStatus.DRAFT,
      customerId,
      billingName: fullName(customer),
      billingEmail: customer.email,
      vatRate: 0,
      subtotal: 0,
      vatAmount: 0,
      total: 0,
      lines: {
        create: [{ description: "", quantity: 1, unitPrice: 0, sortKey: 0 }],
      },
    },
  });
  revalidatePath("/admin/factures");
  return { id: invoice.id };
}

const saveSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["DRAFT", "ISSUED", "PAID", "CANCELLED"]),
  issuedAt: z.string().min(1),
  billingName: z.string().trim().min(1, "Nom de facturation requis"),
  billingAddress: z.string().trim().optional(),
  billingEmail: z.string().trim().optional(),
  vatRate: z.number().min(0).max(100),
  notes: z.string().trim().optional(),
  lines: z
    .array(
      z.object({
        description: z.string().trim(),
        quantity: z.number(),
        unitPrice: z.number(),
      }),
    )
    .min(1),
});

export type SaveInvoiceInput = z.infer<typeof saveSchema>;
export type SaveResult = { ok: true } | { ok: false; error: string };

export async function saveInvoice(
  input: SaveInvoiceInput,
): Promise<SaveResult> {
  await ensureAuth();
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Données invalides.",
    };
  }
  const data = parsed.data;

  // On ne garde que les lignes non vides
  const lines = data.lines.filter(
    (l) => l.description.trim() !== "" || l.unitPrice !== 0,
  );
  if (lines.length === 0) {
    return { ok: false, error: "Ajoutez au moins une ligne." };
  }
  const totals = computeTotals(lines, data.vatRate);

  const issuedAt = new Date(data.issuedAt);
  if (Number.isNaN(issuedAt.getTime())) {
    return { ok: false, error: "Date d'émission invalide." };
  }

  await db.$transaction([
    db.invoiceLine.deleteMany({ where: { invoiceId: data.id } }),
    db.invoice.update({
      where: { id: data.id },
      data: {
        status: data.status as InvoiceStatus,
        issuedAt,
        billingName: data.billingName,
        billingAddress: data.billingAddress || null,
        billingEmail: data.billingEmail || null,
        vatRate: data.vatRate,
        ...totals,
        notes: data.notes || null,
        lines: {
          create: lines.map((l, i) => ({
            description: l.description,
            quantity: l.quantity,
            unitPrice: l.unitPrice,
            sortKey: i,
          })),
        },
      },
    }),
  ]);

  revalidatePath("/admin/factures");
  revalidatePath(`/admin/factures/${data.id}`);
  return { ok: true };
}

export async function deleteInvoice(id: string): Promise<void> {
  await ensureAuth();
  await db.invoiceLine.deleteMany({ where: { invoiceId: id } });
  await db.invoice.delete({ where: { id } });
  revalidatePath("/admin/factures");
}
