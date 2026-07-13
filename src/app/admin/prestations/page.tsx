import { db } from "@/lib/db";
import { PrestationsEditor } from "./prestations-editor";

export const metadata = { title: "Prestations & tarifs — Admin" };

export default async function PrestationsPage() {
  const [categories, services] = await Promise.all([
    db.vehicleCategory.findMany({ orderBy: { sortKey: "asc" } }),
    db.service.findMany({
      orderBy: { sortKey: "asc" },
      include: { prices: true },
    }),
  ]);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Prestations &amp; tarifs</h1>
      <p className="text-muted text-sm mb-6">
        Modifiez les prix, durées et la disponibilité. Les changements sont
        répercutés immédiatement sur le site et la réservation.
      </p>
      <PrestationsEditor
        categories={categories.map((c) => ({ id: c.id, label: c.label }))}
        services={services.map((s) => ({
          id: s.id,
          name: s.name,
          durationMin: s.durationMin,
          active: s.active,
          prices: Object.fromEntries(
            s.prices.map((p) => [p.categoryId, p.price]),
          ),
        }))}
      />
    </div>
  );
}
