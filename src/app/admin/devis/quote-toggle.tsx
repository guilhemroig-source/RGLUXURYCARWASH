"use client";

import { useTransition } from "react";
import { setQuoteStatus } from "@/app/admin/actions";

export function QuoteToggle({ id, status }: { id: string; status: string }) {
  const [pending, startTransition] = useTransition();
  const next = status === "HANDLED" ? "NEW" : "HANDLED";
  const label = status === "HANDLED" ? "Rouvrir" : "Marquer traité";
  return (
    <button
      disabled={pending}
      onClick={() => startTransition(() => setQuoteStatus(id, next))}
      className="text-xs font-medium text-primary hover:text-accent disabled:opacity-50 whitespace-nowrap"
    >
      {pending ? "…" : label}
    </button>
  );
}
