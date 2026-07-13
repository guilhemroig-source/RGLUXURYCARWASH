import { db } from "@/lib/db";
import { HorairesEditor } from "./horaires-editor";

export const metadata = { title: "Horaires — Admin" };

export default async function HorairesPage() {
  const hours = await db.businessHours.findMany();
  const byWeekday = new Map(hours.map((h) => [h.weekday, h]));

  // 1=lundi ... 6=samedi, 0=dimanche (affichage lun→dim)
  const order = [1, 2, 3, 4, 5, 6, 0];
  const rows = order.map((weekday) => {
    const h = byWeekday.get(weekday);
    return {
      weekday,
      isOpen: h?.isOpen ?? false,
      openMin: h?.openMin ?? 8 * 60,
      closeMin: h?.closeMin ?? 18 * 60,
    };
  });

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold mb-1">Horaires d&apos;ouverture</h1>
      <p className="text-muted text-sm mb-6">
        Ces horaires déterminent les créneaux proposés à la réservation.
      </p>
      <HorairesEditor initial={rows} />
    </div>
  );
}
