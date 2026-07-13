"use client";

import { useTransition } from "react";
import { setVoucherStatus } from "@/app/admin/bons/actions";

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-800",
  USED: "bg-gray-200 text-gray-600",
  EXPIRED: "bg-red-100 text-red-700",
};
const STATUS_LABELS: Record<string, string> = {
  ACTIVE: "Actif",
  USED: "Utilisé",
  EXPIRED: "Expiré",
};

export function VoucherStatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${STATUS_STYLES[status]}`}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function VoucherToggle({
  id,
  status,
}: {
  id: string;
  status: string;
}) {
  const [pending, startTransition] = useTransition();
  const next = status === "USED" ? "ACTIVE" : "USED";
  const label = status === "USED" ? "Réactiver" : "Marquer utilisé";
  return (
    <button
      disabled={pending}
      onClick={() => startTransition(() => setVoucherStatus(id, next))}
      className="text-xs font-medium text-primary hover:text-accent disabled:opacity-50 whitespace-nowrap"
    >
      {pending ? "…" : label}
    </button>
  );
}
