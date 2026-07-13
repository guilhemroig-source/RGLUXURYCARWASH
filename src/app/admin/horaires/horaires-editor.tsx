"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { WEEKDAYS } from "@/lib/business";
import { saveHours } from "./actions";

type Row = {
  weekday: number;
  isOpen: boolean;
  openMin: number;
  closeMin: number;
};

function toTime(min: number): string {
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(
    min % 60,
  ).padStart(2, "0")}`;
}
function toMin(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function HorairesEditor({ initial }: { initial: Row[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(initial);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function patch(weekday: number, patch: Partial<Row>) {
    setRows((prev) =>
      prev.map((r) => (r.weekday === weekday ? { ...r, ...patch } : r)),
    );
    setSaved(false);
  }

  function save() {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const res = await saveHours({ hours: rows });
      if (res.ok) {
        setSaved(true);
        router.refresh();
      } else {
        setError(res.error);
      }
    });
  }

  return (
    <div>
      <div className="bg-card rounded-2xl shadow-sm divide-y divide-border">
        {rows.map((r) => (
          <div key={r.weekday} className="flex items-center gap-4 px-4 py-3">
            <div className="w-28 font-medium">{WEEKDAYS[r.weekday]}</div>
            <label className="flex items-center gap-2 text-sm w-24">
              <input
                type="checkbox"
                checked={r.isOpen}
                onChange={(e) => patch(r.weekday, { isOpen: e.target.checked })}
                className="w-4 h-4 accent-[#2a78b7]"
              />
              {r.isOpen ? "Ouvert" : "Fermé"}
            </label>
            {r.isOpen ? (
              <div className="flex items-center gap-2 text-sm">
                <input
                  type="time"
                  value={toTime(r.openMin)}
                  onChange={(e) =>
                    patch(r.weekday, { openMin: toMin(e.target.value) })
                  }
                  className="rounded-lg border border-border bg-background px-2 py-1.5"
                />
                <span className="text-muted">→</span>
                <input
                  type="time"
                  value={toTime(r.closeMin)}
                  onChange={(e) =>
                    patch(r.weekday, { closeMin: toMin(e.target.value) })
                  }
                  className="rounded-lg border border-border bg-background px-2 py-1.5"
                />
              </div>
            ) : (
              <span className="text-sm text-muted">—</span>
            )}
          </div>
        ))}
      </div>

      {error && (
        <p className="text-sm text-danger bg-danger/10 rounded-lg px-3 py-2 mt-4">
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-3 mt-4">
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
  );
}
