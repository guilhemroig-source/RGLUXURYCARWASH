import { db } from "@/lib/db";
import { OptionsEditor } from "./options-editor";

export const metadata = { title: "Options & suppléments — Admin" };

export default async function OptionsPage() {
  const options = await db.serviceOption.findMany({
    orderBy: { sortKey: "asc" },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Options &amp; suppléments</h1>
      <p className="text-muted text-sm mb-6">
        Suppléments proposés à la réservation, en plus de la prestation
        principale.
      </p>
      <OptionsEditor
        initial={options.map((o) => ({
          id: o.id,
          name: o.name,
          price: o.price,
          group: o.group as "INTERIEUR" | "EXTERIEUR" | "BOTH",
          hasQuantity: o.hasQuantity,
          active: o.active,
        }))}
      />
    </div>
  );
}
