import { db } from "@/lib/db";
import { BUSINESS } from "@/lib/business";
import { RelanceButton } from "./relance-button";

export const metadata = { title: "Prospects — Admin" };

function formatWhen(d: Date): string {
  return d.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
}

function formatSlot(startISO: string | null): string | null {
  if (!startISO) return null;
  const d = new Date(startISO);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
}

export default async function ProspectsPage() {
  const leads = await db.lead.findMany({
    orderBy: [{ converted: "asc" }, { updatedAt: "desc" }],
  });

  const open = leads.filter((l) => !l.converted);

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Prospects</h1>
      <p className="text-muted text-sm mb-6">
        Visiteurs ayant saisi leurs coordonnées sans finaliser leur réservation.{" "}
        {open.length} à relancer · {leads.length} au total.
      </p>

      {leads.length === 0 ? (
        <div className="bg-card rounded-2xl p-10 text-center text-muted">
          Aucun prospect pour le moment.
        </div>
      ) : (
        <div className="bg-card rounded-2xl shadow-sm divide-y divide-border">
          {leads.map((l) => {
            const slot = formatSlot(l.startISO);
            return (
              <div
                key={l.id}
                className={`flex flex-wrap items-center gap-4 px-4 py-3 ${
                  l.converted ? "opacity-60" : ""
                }`}
              >
                <div className="flex-1 min-w-[180px]">
                  <div className="font-medium">
                    {l.firstName} {l.lastName ?? ""}
                  </div>
                  <div className="text-xs text-muted">
                    <a href={`mailto:${l.email}`} className="hover:text-accent">
                      {l.email}
                    </a>
                    {l.phone && (
                      <>
                        {" · "}
                        <a
                          href={`tel:${l.phone}`}
                          className="hover:text-accent"
                        >
                          {l.phone}
                        </a>
                      </>
                    )}
                  </div>
                </div>

                <div className="text-xs text-muted min-w-[160px]">
                  {l.serviceName ?? "—"}
                  {l.categoryLabel ? ` · ${l.categoryLabel}` : ""}
                  {slot && <div>Créneau visé : {slot}</div>}
                </div>

                <div className="text-xs text-muted w-32">
                  {formatWhen(l.updatedAt)}
                </div>

                {l.converted ? (
                  <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium bg-green-100 text-green-800">
                    Converti
                  </span>
                ) : l.relanceSentAt ? (
                  <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium bg-blue-100 text-blue-800">
                    Relancé
                  </span>
                ) : (
                  <span className="inline-block rounded-full px-2.5 py-0.5 text-xs font-medium bg-amber-100 text-amber-800">
                    À relancer
                  </span>
                )}

                {!l.converted && (
                  <RelanceButton
                    leadId={l.id}
                    alreadySent={l.relanceSentAt != null}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      <p className="text-xs text-muted mt-4">
        Les prospects inactifs depuis plus de 30&nbsp;minutes sont relancés
        automatiquement par email. Vous pouvez aussi les appeler au {BUSINESS.phone}.
      </p>
    </div>
  );
}
