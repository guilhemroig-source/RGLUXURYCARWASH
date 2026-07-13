"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveServices } from "./actions";

type Category = { id: string; label: string };
type Service = {
  id: string;
  name: string;
  durationMin: number;
  active: boolean;
  prices: Record<string, number>;
};

export function PrestationsEditor({
  categories,
  services: initial,
}: {
  categories: Category[];
  services: Service[];
}) {
  const router = useRouter();
  const [services, setServices] = useState<Service[]>(initial);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function patch(id: string, patch: Partial<Service>) {
    setServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    );
    setSaved(false);
  }
  function patchPrice(id: string, categoryId: string, price: number) {
    setServices((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, prices: { ...s.prices, [categoryId]: price } } : s,
      ),
    );
    setSaved(false);
  }

  function save() {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const res = await saveServices({
        services: services.map((s) => ({
          id: s.id,
          name: s.name,
          durationMin: s.durationMin,
          active: s.active,
          prices: categories.map((c) => ({
            categoryId: c.id,
            price: s.prices[c.id] ?? 0,
          })),
        })),
      });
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
      <div className="bg-card rounded-2xl shadow-sm overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="text-left text-muted border-b border-border">
              <th className="px-4 py-3 font-medium">Prestation</th>
              <th className="px-3 py-3 font-medium w-24">Durée (min)</th>
              {categories.map((c) => (
                <th key={c.id} className="px-3 py-3 font-medium w-28 text-center">
                  {c.label} (€)
                </th>
              ))}
              <th className="px-3 py-3 font-medium w-20 text-center">Active</th>
            </tr>
          </thead>
          <tbody>
            {services.map((s) => (
              <tr
                key={s.id}
                className={`border-b border-border/60 ${s.active ? "" : "opacity-60"}`}
              >
                <td className="px-4 py-2">
                  <input
                    value={s.name}
                    onChange={(e) => patch(s.id, { name: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-2 py-1.5"
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    min={5}
                    step={5}
                    value={s.durationMin}
                    onChange={(e) =>
                      patch(s.id, { durationMin: parseInt(e.target.value) || 0 })
                    }
                    className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-right"
                  />
                </td>
                {categories.map((c) => (
                  <td key={c.id} className="px-3 py-2">
                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={s.prices[c.id] ?? 0}
                      onChange={(e) =>
                        patchPrice(s.id, c.id, parseFloat(e.target.value) || 0)
                      }
                      className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-right"
                    />
                  </td>
                ))}
                <td className="px-3 py-2 text-center">
                  <input
                    type="checkbox"
                    checked={s.active}
                    onChange={(e) => patch(s.id, { active: e.target.checked })}
                    className="w-4 h-4 accent-[#2a78b7]"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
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
          {pending ? "Enregistrement…" : "Enregistrer les modifications"}
        </button>
      </div>
    </div>
  );
}
