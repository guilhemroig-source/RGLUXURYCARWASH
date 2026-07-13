import { LOYALTY_THRESHOLD } from "@/lib/loyalty";

export function LoyaltyCard({ points }: { points: number }) {
  const current = points % LOYALTY_THRESHOLD;
  const rewards = Math.floor(points / LOYALTY_THRESHOLD);
  const remaining = LOYALTY_THRESHOLD - current;

  return (
    <div className="rounded-2xl bg-primary text-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-accent font-bold tracking-[0.15em] text-[10px] uppercase">
            Carte de fidélité
          </div>
          <div className="text-sm text-white/70 mt-0.5">
            {current === 0 && points > 0
              ? "Récompense débloquée 🎉"
              : `Plus que ${remaining} lavage${remaining > 1 ? "s" : ""} avant la récompense`}
          </div>
        </div>
        <div className="text-right text-xs text-white/60">
          {points} lavage{points > 1 ? "s" : ""}
          <br />
          {rewards} offert{rewards > 1 ? "s" : ""}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-10 gap-2">
        {Array.from({ length: LOYALTY_THRESHOLD }).map((_, i) => (
          <div
            key={i}
            className={`aspect-square rounded-full flex items-center justify-center text-xs font-bold border ${
              i < current
                ? "bg-accent border-accent text-white"
                : "border-white/30 text-white/40"
            }`}
          >
            {i < current ? "✓" : i + 1}
          </div>
        ))}
      </div>
      <div className="mt-3 text-[11px] text-white/50">
        {LOYALTY_THRESHOLD} lavages = 1 nettoyage extérieur offert
      </div>
    </div>
  );
}
