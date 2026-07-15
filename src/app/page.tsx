import Link from "next/link";
import { getCatalog } from "@/lib/catalog";
import { formatPrice, formatDuration } from "@/lib/format";
import { BUSINESS } from "@/lib/business";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { WheelPopup } from "@/components/wheel-popup";
import { HeroReviews } from "@/components/hero-reviews";
import { StructuredData } from "@/components/structured-data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { categories, services } = await getCatalog();

  return (
    <>
      <StructuredData services={services} />
      <SiteHeader />

      {/* HERO */}
      <section className="relative bg-primary text-white overflow-hidden">
        {/* Vidéo de fond (poster = image de repli si la vidéo est absente) */}
        <video
          aria-hidden
          autoPlay
          muted
          loop
          playsInline
          poster="/hero.jpg"
          className="absolute inset-0 w-full h-full object-cover"
        >
          <source src="/hero.mp4" type="video/mp4" />
        </video>
        {/* Voile dégradé pour la lisibilité du texte */}
        <div
          aria-hidden
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(20,22,27,0.92) 0%, rgba(20,22,27,0.75) 38%, rgba(20,22,27,0.30) 70%, rgba(20,22,27,0.10) 100%)",
          }}
        />
        <div className="relative mx-auto max-w-6xl px-4 pt-32 pb-20 sm:pt-40 sm:pb-28">
          <p className="text-accent font-semibold tracking-[0.25em] uppercase text-xs">
            Narbonne · Nettoyage automobile premium
          </p>
          <h1 className="mt-4 text-4xl sm:text-6xl font-bold leading-[1.05] max-w-3xl">
            Votre véhicule mérite un soin{" "}
            <span className="text-accent">d&apos;exception</span>.
          </h1>
          <p className="mt-6 text-lg text-white/70 max-w-xl">
            Nettoyage intérieur, extérieur, traitement céramique et teintage de
            vitres. Travail soigné à la main, sans rouleau ni micro-rayures.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              href="/reservation"
              className="rounded-full bg-accent text-accent-fg font-semibold px-7 py-3 hover:opacity-90 transition"
            >
              Réserver un créneau
            </Link>
            <a
              href={BUSINESS.phoneHref}
              className="rounded-full border border-white/25 px-7 py-3 font-medium hover:bg-white/10 transition"
            >
              {BUSINESS.phone}
            </a>
          </div>
          <HeroReviews />
        </div>
      </section>

      {/* PRESTATIONS / TARIFS */}
      <section id="prestations" className="mx-auto max-w-6xl px-4 py-20">
        <div className="text-center max-w-2xl mx-auto">
          <h2 className="text-3xl font-bold">Prestations &amp; tarifs</h2>
          <p className="mt-3 text-muted">
            Des tarifs clairs selon le gabarit de votre véhicule.
          </p>
        </div>

        <div className="mt-10 overflow-x-auto">
          <table className="w-full min-w-[640px] border-separate border-spacing-y-2">
            <thead>
              <tr className="text-left text-sm text-muted">
                <th className="px-4 py-2 font-medium">Prestation</th>
                {categories.map((c) => (
                  <th key={c.id} className="px-4 py-2 font-medium text-center">
                    {c.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {services.map((s) => (
                <tr key={s.id} className="bg-card shadow-sm">
                  <td className="px-4 py-4 rounded-l-xl">
                    <div className="font-semibold">{s.name}</div>
                    {s.description && (
                      <div className="text-sm text-muted mt-0.5 max-w-md">
                        {s.description}
                      </div>
                    )}
                    <div className="text-xs text-accent mt-1 font-medium">
                      ~ {formatDuration(s.durationMin)}
                    </div>
                  </td>
                  {s.quoteOnly ? (
                    <td
                      colSpan={categories.length}
                      className="px-4 py-4 text-center font-semibold rounded-r-xl"
                    >
                      <span className="text-accent">Sur devis</span>
                    </td>
                  ) : (
                    categories.map((c, i) => (
                      <td
                        key={c.id}
                        className={`px-4 py-4 text-center font-semibold ${
                          i === categories.length - 1 ? "rounded-r-xl" : ""
                        }`}
                      >
                        {s.prices[c.id] != null
                          ? formatPrice(s.prices[c.id])
                          : "—"}
                      </td>
                    ))
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-10 text-center">
          <Link
            href="/reservation"
            className="inline-block rounded-full bg-primary text-primary-fg font-semibold px-7 py-3 hover:opacity-90 transition"
          >
            Réserver maintenant
          </Link>
        </div>
      </section>

      {/* CONTACT / HORAIRES */}
      <section className="bg-muted-bg">
        <div className="mx-auto max-w-6xl px-4 py-16 grid gap-10 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-bold">Nous trouver</h2>
            <p className="mt-3 text-muted">{BUSINESS.address}</p>
            <p className="mt-1">
              <a
                href={BUSINESS.phoneHref}
                className="font-semibold text-primary hover:text-accent"
              >
                {BUSINESS.phone}
              </a>
            </p>
          </div>
          <div>
            <h2 className="text-2xl font-bold">Horaires d&apos;ouverture</h2>
            <ul className="mt-3 space-y-1">
              {BUSINESS.hoursLabel.map((h) => (
                <li
                  key={h.days}
                  className="flex justify-between max-w-sm border-b border-border/60 py-1.5"
                >
                  <span className="text-muted">{h.days}</span>
                  <span className="font-medium">{h.hours}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <SiteFooter />
      <WheelPopup />
    </>
  );
}
