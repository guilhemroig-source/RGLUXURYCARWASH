import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { NewBookingForm } from "./new-booking-form";

export const metadata = { title: "Nouveau RDV — Admin" };

export default async function NewBookingPage() {
  const { categories, services, options } = await getCatalog();
  return (
    <div className="max-w-2xl">
      <Link href="/admin" className="text-sm text-muted hover:text-foreground">
        ← Agenda
      </Link>
      <h1 className="text-2xl font-bold mt-2 mb-6">Nouveau rendez-vous</h1>
      <NewBookingForm
        categories={categories}
        services={services}
        options={options}
      />
    </div>
  );
}
