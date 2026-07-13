"use client";

import { useTransition } from "react";
import { setBookingStatus } from "@/app/admin/actions";

export const STATUS_LABELS: Record<string, string> = {
  PENDING: "À confirmer",
  CONFIRMED: "Confirmé",
  DONE: "Réalisé",
  CANCELLED: "Annulé",
  NO_SHOW: "Absent",
};

const STATUS_STYLES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  CONFIRMED: "bg-blue-100 text-blue-800",
  DONE: "bg-green-100 text-green-800",
  CANCELLED: "bg-gray-200 text-gray-600",
  NO_SHOW: "bg-red-100 text-red-700",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
        STATUS_STYLES[status] ?? "bg-gray-100 text-gray-700"
      }`}
    >
      {STATUS_LABELS[status] ?? status}
    </span>
  );
}

export function StatusSelect({
  bookingId,
  status,
}: {
  bookingId: string;
  status: string;
}) {
  const [pending, startTransition] = useTransition();
  return (
    <select
      value={status}
      disabled={pending}
      onChange={(e) => {
        const next = e.target.value;
        startTransition(() => setBookingStatus(bookingId, next));
      }}
      className="rounded-lg border border-border bg-card px-2 py-1 text-xs outline-none focus:border-accent disabled:opacity-60"
    >
      {Object.entries(STATUS_LABELS).map(([value, label]) => (
        <option key={value} value={value}>
          {label}
        </option>
      ))}
    </select>
  );
}
