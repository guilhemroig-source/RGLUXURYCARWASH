import { db } from "@/lib/db";

export type CategoryDTO = { id: string; label: string };

export type ServiceWithPrices = {
  id: string;
  name: string;
  description: string | null;
  durationMin: number;
  quoteOnly: boolean; // sur devis (pas de réservation directe)
  // map categoryId -> price
  prices: Record<string, number>;
};

export type OptionDTO = {
  id: string;
  name: string;
  price: number;
  group: "INTERIEUR" | "EXTERIEUR" | "BOTH";
  hasQuantity: boolean;
};

// Catalogue complet (catégories + services actifs + options actives)
export async function getCatalog(): Promise<{
  categories: CategoryDTO[];
  services: ServiceWithPrices[];
  options: OptionDTO[];
}> {
  const [categories, services, options] = await Promise.all([
    db.vehicleCategory.findMany({ orderBy: { sortKey: "asc" } }),
    db.service.findMany({
      where: { active: true },
      orderBy: { sortKey: "asc" },
      include: { prices: true },
    }),
    db.serviceOption.findMany({
      where: { active: true },
      orderBy: { sortKey: "asc" },
    }),
  ]);

  return {
    categories: categories.map((c) => ({ id: c.id, label: c.label })),
    services: services.map((s) => ({
      id: s.id,
      name: s.name,
      description: s.description,
      durationMin: s.durationMin,
      quoteOnly: s.quoteOnly,
      prices: Object.fromEntries(s.prices.map((p) => [p.categoryId, p.price])),
    })),
    options: options.map((o) => ({
      id: o.id,
      name: o.name,
      price: o.price,
      group: o.group as OptionDTO["group"],
      hasQuantity: o.hasQuantity,
    })),
  };
}
