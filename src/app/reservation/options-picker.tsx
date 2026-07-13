"use client";

import type { OptionDTO } from "@/lib/catalog";
import { formatPrice } from "@/lib/format";

// État de sélection : optionId -> quantité (>=1 = sélectionnée)
export type SelectedOptions = Record<string, number>;

const GROUP_LABELS: Record<OptionDTO["group"], string> = {
  INTERIEUR: "Intérieur",
  EXTERIEUR: "Extérieur",
  BOTH: "Intérieur & extérieur",
};
const GROUP_ORDER: OptionDTO["group"][] = ["INTERIEUR", "EXTERIEUR", "BOTH"];

export function optionsTotal(
  options: OptionDTO[],
  selected: SelectedOptions,
): number {
  return options.reduce((sum, o) => {
    const qty = selected[o.id] ?? 0;
    return sum + (qty > 0 ? o.price * qty : 0);
  }, 0);
}

export function optionsToInput(
  selected: SelectedOptions,
): { optionId: string; quantity: number }[] {
  return Object.entries(selected)
    .filter(([, qty]) => qty > 0)
    .map(([optionId, quantity]) => ({ optionId, quantity }));
}

export function OptionsPicker({
  options,
  selected,
  onChange,
}: {
  options: OptionDTO[];
  selected: SelectedOptions;
  onChange: (next: SelectedOptions) => void;
}) {
  function toggle(o: OptionDTO) {
    const next = { ...selected };
    if (next[o.id]) delete next[o.id];
    else next[o.id] = 1;
    onChange(next);
  }
  function setQty(o: OptionDTO, qty: number) {
    const next = { ...selected };
    if (qty <= 0) delete next[o.id];
    else next[o.id] = qty;
    onChange(next);
  }

  return (
    <div className="space-y-5">
      {GROUP_ORDER.map((group) => {
        const groupOptions = options.filter((o) => o.group === group);
        if (groupOptions.length === 0) return null;
        return (
          <div key={group}>
            <div className="text-xs font-semibold uppercase tracking-wide text-muted mb-2">
              {GROUP_LABELS[group]}
            </div>
            <div className="space-y-2">
              {groupOptions.map((o) => {
                const active = (selected[o.id] ?? 0) > 0;
                return (
                  <div
                    key={o.id}
                    className={`rounded-xl border p-3 flex items-center gap-3 transition ${
                      active ? "border-accent bg-accent-soft" : "border-border"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={active}
                      onChange={() => toggle(o)}
                      className="w-4 h-4 accent-[#2a78b7]"
                    />
                    <button
                      type="button"
                      onClick={() => toggle(o)}
                      className="flex-1 text-left text-sm font-medium"
                    >
                      {o.name}
                    </button>
                    {o.hasQuantity && active && (
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted">Nb&nbsp;:</span>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={selected[o.id] ?? 1}
                          onChange={(e) =>
                            setQty(o, parseInt(e.target.value) || 1)
                          }
                          className="w-14 rounded-lg border border-border bg-card px-2 py-1 text-sm text-right"
                        />
                      </div>
                    )}
                    <span className="font-semibold whitespace-nowrap text-sm">
                      +{formatPrice(o.price)}
                      {o.hasQuantity ? " /siège" : ""}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
