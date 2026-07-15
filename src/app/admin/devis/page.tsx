import { db } from "@/lib/db";
import { BUSINESS } from "@/lib/business";
import { QuoteToggle } from "./quote-toggle";

export const metadata = {
  title: "Devis — Admin",
  robots: { index: false, follow: false },
};

function formatWhen(d: Date): string {
  return d.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
}

export default async function DevisPage() {
  const quotes = await db.quoteRequest.findMany({
    orderBy: [{ status: "asc" }, { createdAt: "desc" }],
  });

  const open = quotes.filter((q) => q.status === "NEW");

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Demandes de devis</h1>
      <p className="text-muted text-sm mb-6">
        Prestations sur devis (teintage…). {open.length} à traiter ·{" "}
        {quotes.length} au total.
      </p>

      {quotes.length === 0 ? (
        <div className="bg-card rounded-2xl p-10 text-center text-muted">
          Aucune demande de devis pour le moment.
        </div>
      ) : (
        <div className="bg-card rounded-2xl shadow-sm divide-y divide-border">
          {quotes.map((q) => (
            <div
              key={q.id}
              className={`px-4 py-3 ${q.status === "HANDLED" ? "opacity-60" : ""}`}
            >
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex-1 min-w-[180px]">
                  <div className="font-medium">
                    {q.firstName} {q.lastName ?? ""}
                  </div>
                  <div className="text-xs text-muted">
                    <a href={`mailto:${q.email}`} className="hover:text-accent">
                      {q.email}
                    </a>
                    {" · "}
                    <a href={`tel:${q.phone}`} className="hover:text-accent">
                      {q.phone}
                    </a>
                  </div>
                </div>
                <div className="text-xs text-muted min-w-[160px]">
                  {q.serviceName}
                  {q.categoryLabel ? ` · ${q.categoryLabel}` : ""}
                  {q.makeModel ? <div>{q.makeModel}</div> : null}
                </div>
                <div className="text-xs text-muted w-32">
                  {formatWhen(q.createdAt)}
                </div>
                {q.status === "HANDLED" ? (
                  <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium bg-green-100 text-green-800">
                    Traité
                  </span>
                ) : (
                  <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium bg-amber-100 text-amber-800">
                    À traiter
                  </span>
                )}
                <QuoteToggle id={q.id} status={q.status} />
              </div>
              {q.message && (
                <p className="text-sm text-muted mt-2 bg-muted-bg rounded-lg px-3 py-2">
                  {q.message}
                </p>
              )}
            </div>
          ))}
        </div>
      )}

      <p className="text-xs text-muted mt-4">
        Recontactez le client pour établir le devis, puis marquez la demande
        comme traitée. Besoin d&apos;aide&nbsp;? {BUSINESS.phone}.
      </p>
    </div>
  );
}
