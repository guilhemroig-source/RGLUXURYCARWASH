"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveOptions } from "./actions";

type Row = {
  id?: string;
  name: string;
  price: number;
  group: "INTERIEUR" | "EXTERIEUR" | "BOTH";
  hasQuantity: boolean;
  active: boolean;
};

const GROUP_OPTIONS: { value: Row["group"]; label: string }[] = [
  { value: "INTERIEUR", label: "Intérieur" },
  { value: "EXTERIEUR", label: "Extérieur" },
  { value: "BOTH", label: "Les deux" },
];

export function OptionsEditor({ initial }: { initial: Row[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[]>(initial);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function patch(i: number, patch: Partial<Row>) {
    setRows((prev) => prev.map((r, idx) => (idx === i ? { ...r, ...patch } : r)));
    setSaved(false);
  }
  function addRow() {
    setRows((prev) => [
      ...prev,
      { name: "", price: 0, group: "INTERIEUR", hasQuantity: false, active: true },
    ]);
    setSaved(false);
  }
  function removeRow(i: number) {
    setRows((prev) => prev.filter((_, idx) => idx !== i));
    setSaved(false);
  }

  function save() {
    setError(null);
    setSaved(false);
    startTransition(async () => {
      const res = await saveOptions({ options: rows });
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
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-left text-muted border-b border-border">
              <th className="px-4 py-3 font-medium">Nom</th>
              <th className="px-3 py-3 font-medium w-36">Groupe</th>
              <th className="px-3 py-3 font-medium w-24">Prix (€)</th>
              <th className="px-3 py-3 font-medium w-20 text-center">Quantité</th>
              <th className="px-3 py-3 font-medium w-16 text-center">Active</th>
              <th className="px-3 py-3 w-8"></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.id ?? `new-${i}`} className="border-b border-border/60">
                <td className="px-4 py-2">
                  <input
                    value={r.name}
                    onChange={(e) => patch(i, { name: e.target.value })}
                    className="w-full rounded-lg border border-border bg-background px-2 py-1.5"
                  />
                </td>
                <td className="px-3 py-2">
                  <select
                    value={r.group}
                    onChange={(e) => patch(i, { group: e.target.value as Row["group"] })}
                    className="w-full rounded-lg border border-border bg-background px-2 py-1.5"
                  >
                    {GROUP_OPTIONS.map((g) => (
                      <option key={g.value} value={g.value}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-3 py-2">
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={r.price}
                    onChange={(e) => patch(i, { price: parseFloat(e.target.value) || 0 })}
                    className="w-full rounded-lg border border-border bg-background px-2 py-1.5 text-right"
                  />
                </td>
                <td className="px-3 py-2 text-center">
                  <input
                    type="checkbox"
                    checked={r.hasQuantity}
                    onChange={(e) => patch(i, { hasQuantity: e.target.checked })}
                    className="w-4 h-4 accent-[#2a78b7]"
                  />
                </td>
                <td className="px-3 py-2 text-center">
                  <input
                    type="checkbox"
                    checked={r.active}
                    onChange={(e) => patch(i, { active: e.target.checked })}
                    className="w-4 h-4 accent-[#2a78b7]"
                  />
                </td>
                <td className="px-3 py-2 text-center">
                  <button
                    onClick={() => removeRow(i)}
                    className="text-muted hover:text-danger"
                    title="Retirer"
                    type="button"
                  >
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button
        onClick={addRow}
        type="button"
        className="mt-3 text-sm font-medium text-primary hover:text-accent"
      >
        + Ajouter une option
      </button>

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
