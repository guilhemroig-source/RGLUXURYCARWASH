import Link from "next/link";
import { requireAuth } from "@/lib/auth-guard";
import { Logo } from "@/components/logo";
import { PaymentNotice } from "@/components/payment-notice";
import { logout } from "./actions";

export const metadata = {
  title: "Admin — RG Luxury Car Wash",
  robots: { index: false, follow: false },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAuth();

  return (
    <div className="min-h-screen flex flex-col">
      <PaymentNotice />
      <header className="bg-primary text-white print:hidden">
        <div className="mx-auto max-w-6xl px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/admin" className="flex items-center gap-3">
              <Logo size={38} badge />
              <span className="font-semibold hidden sm:inline">Administration</span>
            </Link>
            <nav className="flex items-center gap-4 text-sm text-white/80">
              <Link href="/admin" className="hover:text-white">
                Tableau de bord
              </Link>
              <Link href="/admin/analytics" className="hover:text-white">
                Trafic
              </Link>
              <Link href="/admin/agenda" className="hover:text-white">
                Agenda
              </Link>
              <Link href="/admin/clients" className="hover:text-white">
                Clients
              </Link>
              <Link href="/admin/prospects" className="hover:text-white">
                Prospects
              </Link>
              <Link href="/admin/devis" className="hover:text-white">
                Devis
              </Link>
              <Link href="/admin/factures" className="hover:text-white">
                Factures
              </Link>
              <Link href="/admin/bons" className="hover:text-white">
                Bons
              </Link>
              <Link href="/admin/prestations" className="hover:text-white">
                Tarifs
              </Link>
              <Link href="/admin/options" className="hover:text-white">
                Options
              </Link>
              <Link href="/admin/horaires" className="hover:text-white">
                Horaires
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/admin/compte" className="text-sm text-white/70 hover:text-white">
              Compte
            </Link>
            <form action={logout}>
              <button className="text-sm text-white/70 hover:text-white">
                Déconnexion
              </button>
            </form>
          </div>
        </div>
      </header>
      <main className="flex-1 bg-muted-bg print:bg-white">
        <div className="mx-auto max-w-6xl px-4 py-8 print:p-0 print:max-w-none">
          {children}
        </div>
      </main>
    </div>
  );
}
