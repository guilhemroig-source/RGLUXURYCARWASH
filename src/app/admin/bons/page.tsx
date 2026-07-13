import { db } from "@/lib/db";
import { VoucherStatusBadge, VoucherToggle } from "@/components/voucher-badge";

export const metadata = { title: "Bons & récompenses — Admin" };

const SOURCE_LABELS: Record<string, string> = {
  LOYALTY: "Fidélité",
  WHEEL: "Roue",
  MANUAL: "Manuel",
};

export default async function BonsPage() {
  const vouchers = await db.voucher.findMany({
    orderBy: { createdAt: "desc" },
    include: { customer: true },
  });

  const active = vouchers.filter((v) => v.status === "ACTIVE").length;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Bons &amp; récompenses</h1>
      <p className="text-muted text-sm mb-6">
        {active} bon{active > 1 ? "s" : ""} actif{active > 1 ? "s" : ""} ·{" "}
        {vouchers.length} au total
      </p>

      {vouchers.length === 0 ? (
        <div className="bg-card rounded-2xl p-10 text-center text-muted">
          Aucun bon émis pour le moment.
        </div>
      ) : (
        <div className="bg-card rounded-2xl shadow-sm divide-y divide-border">
          {vouchers.map((v) => (
            <div key={v.id} className="flex flex-wrap items-center gap-4 px-4 py-3">
              <span className="font-mono font-bold text-accent w-28">{v.code}</span>
              <div className="flex-1 min-w-[160px]">
                <div className="font-medium">{v.label}</div>
                <div className="text-xs text-muted">
                  {SOURCE_LABELS[v.source] ?? v.source}
                  {v.customer
                    ? ` · ${v.customer.firstName} ${v.customer.lastName ?? ""}`
                    : v.email
                      ? ` · ${v.email}`
                      : v.phone
                        ? ` · ${v.phone}`
                        : ""}
                </div>
              </div>
              <div className="text-xs text-muted w-28">
                {v.expiresAt
                  ? `Exp. ${v.expiresAt.toLocaleDateString("fr-FR")}`
                  : "Sans expiration"}
              </div>
              <VoucherStatusBadge status={v.status} />
              <VoucherToggle id={v.id} status={v.status} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
