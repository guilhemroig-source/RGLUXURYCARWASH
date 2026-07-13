import { getCatalog } from "@/lib/catalog";
import { BUSINESS } from "@/lib/business";
import { Logo } from "@/components/logo";
import { ReservationWizard } from "./reservation-wizard";

export const metadata = { title: "Réserver — RG Luxury Car Wash" };

export const dynamic = "force-dynamic";

export default async function ReservationPage() {
  const { categories, services, options } = await getCatalog();

  return (
    <main className="min-h-screen bg-muted-bg">
      <header className="bg-primary text-white">
        <div className="mx-auto max-w-3xl px-4 h-16 flex items-center justify-between">
          <Logo href="/" size={38} badge />
          <a href={BUSINESS.phoneHref} className="text-sm text-white/80 hover:text-white">
            {BUSINESS.phone}
          </a>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-2xl font-bold">Réserver un rendez-vous</h1>
        <p className="text-muted mt-1 text-sm">
          Quelques étapes et c&apos;est réservé. Règlement sur place.
        </p>

        <div className="mt-6">
          <ReservationWizard
            categories={categories}
            services={services}
            options={options}
          />
        </div>
      </div>
    </main>
  );
}
