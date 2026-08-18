import { getAnalytics } from "@/lib/analytics";

export const metadata = {
  title: "Trafic — Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const PAGE_LABELS: Record<string, string> = {
  "/": "Accueil",
  "/reservation": "Réservation",
};

function Kpi({ label, value, sub }: { label: string; value: number; sub?: string }) {
  return (
    <div className="bg-card rounded-2xl shadow-sm p-5">
      <div className="text-sm text-muted">{label}</div>
      <div className="text-3xl font-bold mt-1">{value.toLocaleString("fr-FR")}</div>
      {sub && <div className="text-xs text-muted mt-1">{sub}</div>}
    </div>
  );
}

export default async function AnalyticsPage() {
  const s = await getAnalytics();
  const maxDay = Math.max(1, ...s.byDay.map((d) => d.views));
  const totalDevices = s.devices.mobile + s.devices.desktop;
  const mobilePct = totalDevices ? Math.round((s.devices.mobile / totalDevices) * 100) : 0;

  return (
    <div>
      <h1 className="text-2xl font-bold mb-1">Trafic du site</h1>
      <p className="text-muted text-sm mb-6">
        Analytics maison, sans cookie ni traceur externe. {s.totalViews.toLocaleString("fr-FR")} pages vues au total.
      </p>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <Kpi label="Visiteurs aujourd'hui" value={s.visitors.today} sub={`${s.views.today} pages vues`} />
        <Kpi label="Visiteurs (7 jours)" value={s.visitors.d7} sub={`${s.views.d7} pages vues`} />
        <Kpi label="Visiteurs (30 jours)" value={s.visitors.d30} sub={`${s.views.d30} pages vues`} />
      </div>

      {/* Graphique 14 jours */}
      <div className="bg-card rounded-2xl shadow-sm p-5 mt-4">
        <h2 className="font-semibold mb-4">Pages vues — 14 derniers jours</h2>
        {s.totalViews === 0 ? (
          <p className="text-sm text-muted py-8 text-center">
            Aucune donnée pour l&apos;instant. Les visites s&apos;afficheront ici dès que le site recevra du trafic.
          </p>
        ) : (
          <div className="flex items-end gap-1.5 h-40">
            {s.byDay.map((d) => (
              <div key={d.date} className="flex-1 flex flex-col items-center gap-1 group">
                <div className="w-full flex items-end justify-center h-32">
                  <div
                    className="w-full max-w-[24px] bg-accent/80 rounded-t hover:bg-accent transition-all relative"
                    style={{ height: `${Math.max(3, (d.views / maxDay) * 100)}%` }}
                    title={`${d.date} : ${d.views} vues · ${d.visitors} visiteurs`}
                  />
                </div>
                <span className="text-[10px] text-muted">
                  {new Date(`${d.date}T00:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "numeric" })}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-4 mt-4">
        {/* Pages populaires */}
        <div className="bg-card rounded-2xl shadow-sm p-5">
          <h2 className="font-semibold mb-3">Pages les plus vues (30 j)</h2>
          {s.topPages.length === 0 ? (
            <p className="text-sm text-muted">—</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {s.topPages.map((p) => (
                <li key={p.path} className="flex justify-between">
                  <span className="text-muted">{PAGE_LABELS[p.path] ?? p.path}</span>
                  <span className="font-semibold">{p.views}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Sources */}
        <div className="bg-card rounded-2xl shadow-sm p-5">
          <h2 className="font-semibold mb-3">Sources externes (30 j)</h2>
          {s.topReferrers.length === 0 ? (
            <p className="text-sm text-muted">
              Aucune source externe enregistrée (accès direct, ou trafic pas encore reçu).
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {s.topReferrers.map((r) => (
                <li key={r.referrer} className="flex justify-between">
                  <span className="text-muted">{r.referrer}</span>
                  <span className="font-semibold">{r.views}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Appareils */}
      <div className="bg-card rounded-2xl shadow-sm p-5 mt-4">
        <h2 className="font-semibold mb-3">Appareils (30 j)</h2>
        {totalDevices === 0 ? (
          <p className="text-sm text-muted">—</p>
        ) : (
          <div>
            <div className="flex h-4 rounded-full overflow-hidden bg-border">
              <div className="bg-accent" style={{ width: `${mobilePct}%` }} />
            </div>
            <div className="flex justify-between text-sm mt-2">
              <span>📱 Mobile : <strong>{mobilePct}%</strong> ({s.devices.mobile})</span>
              <span>💻 Ordinateur : <strong>{100 - mobilePct}%</strong> ({s.devices.desktop})</span>
            </div>
          </div>
        )}
      </div>

      <p className="text-xs text-muted mt-4">
        Visiteurs uniques estimés via un identifiant anonyme qui change chaque jour
        (impossible d&apos;identifier ou suivre une personne). Conforme RGPD, sans bandeau cookies.
      </p>
    </div>
  );
}
