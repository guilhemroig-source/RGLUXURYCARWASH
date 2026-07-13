import Link from "next/link";
import { BUSINESS } from "@/lib/business";
import { Logo } from "@/components/logo";

export function SiteFooter() {
  return (
    <footer className="bg-primary text-white/70">
      <div className="mx-auto max-w-6xl px-4 py-12 grid gap-8 sm:grid-cols-3">
        <div>
          <Logo size={56} badge />
          <p className="mt-3 text-sm">{BUSINESS.tagline}</p>
        </div>
        <div className="text-sm">
          <p className="text-white font-semibold mb-2">Contact</p>
          <p>{BUSINESS.address}</p>
          <p className="mt-1">
            <a href={BUSINESS.phoneHref} className="hover:text-white">
              {BUSINESS.phone}
            </a>
          </p>
        </div>
        <div className="text-sm">
          <p className="text-white font-semibold mb-2">Horaires</p>
          {BUSINESS.hoursLabel.map((h) => (
            <p key={h.days} className="flex justify-between max-w-[220px]">
              <span>{h.days}</span>
              <span className="text-white/90">{h.hours}</span>
            </p>
          ))}
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-6xl px-4 py-4 flex items-center justify-between text-xs">
          <span>
            © {new Date().getFullYear()} {BUSINESS.name}
          </span>
          <span className="flex gap-4">
            <Link href="/espace" className="hover:text-white">
              Espace membre
            </Link>
            <Link href="/login" className="hover:text-white">
              Espace admin
            </Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
