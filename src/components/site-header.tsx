import Link from "next/link";
import { BUSINESS } from "@/lib/business";
import { Logo } from "@/components/logo";

export function SiteHeader() {
  return (
    <header className="absolute top-0 inset-x-0 z-20">
      <div className="mx-auto max-w-6xl px-4 h-20 flex items-center justify-between">
        <Logo href="/" size={48} badge />
        <nav className="flex items-center gap-6 text-sm text-white/80">
          <a href="#prestations" className="hidden sm:inline hover:text-white">
            Prestations
          </a>
          <Link href="/espace" className="hidden sm:inline hover:text-white">
            Espace membre
          </Link>
          <Link href="/login" className="hidden sm:inline hover:text-white">
            Admin
          </Link>
          <a href={BUSINESS.phoneHref} className="hidden sm:inline hover:text-white">
            {BUSINESS.phone}
          </a>
          <Link
            href="/reservation"
            className="rounded-full bg-accent text-accent-fg font-semibold px-5 py-2 hover:opacity-90 transition"
          >
            Réserver
          </Link>
        </nav>
      </div>
    </header>
  );
}
