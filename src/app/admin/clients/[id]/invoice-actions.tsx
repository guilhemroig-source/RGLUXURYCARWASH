"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createInvoiceForBooking,
  createBlankInvoice,
} from "@/app/admin/factures/actions";

export function BookingInvoiceButton({
  bookingId,
  invoiceId,
}: {
  bookingId: string;
  invoiceId: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  if (invoiceId) {
    return (
      <button
        onClick={() => router.push(`/admin/factures/${invoiceId}`)}
        className="text-xs font-medium text-primary hover:text-accent whitespace-nowrap"
      >
        Voir facture
      </button>
    );
  }

  return (
    <button
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const { id } = await createInvoiceForBooking(bookingId);
          router.push(`/admin/factures/${id}`);
        })
      }
      className="text-xs font-medium text-primary hover:text-accent whitespace-nowrap disabled:opacity-50"
    >
      {pending ? "…" : "Facturer"}
    </button>
  );
}

export function NewInvoiceButton({ customerId }: { customerId: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          const { id } = await createBlankInvoice(customerId);
          router.push(`/admin/factures/${id}`);
        })
      }
      className="rounded-full bg-primary text-primary-fg font-semibold px-4 py-1.5 text-xs hover:opacity-90 disabled:opacity-50"
    >
      + Nouvelle facture
    </button>
  );
}
