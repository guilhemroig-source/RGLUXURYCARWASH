import Link from "next/link";
import { getDashboardStats } from "@/lib/stats";
import { formatPrice } from "@/lib/format";
import { BarChart, DonutChart, HBarList, CHART_PALETTE } from "@/components/charts";
import { RemindersButton } from "./reminders-button";

export const metadata = { title: "Tableau de bord — Admin" };

const STATUS_META: Record<string, { label: string; color: string }> = {
  CONFIRMED: { label: "Confirmé", color: "#2a78b7" },
  PENDING: { label: "À confirmer", color: "#e0a818" },
  DONE: { label: "Réalisé", color: "#2f8f5b" },
  NO_SHOW: { label: "Absent", color: "#c0392b" },
  CANCELLED: { label: "Annulé", color: "#9aa3ad" },
};

export default async function DashboardPage() {
  const s = await getDashboardStats();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold">Tableau de bord</h1>
        <div className="flex gap-2 items-center">
          <RemindersButton />
          <Link
            href="/admin/agenda"
            className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium hover:border-accent"
          >
            Agenda
          </Link>
          <Link
            href="/admin/nouveau"
            className="rounded-full bg-primary text-primary-fg font-semibold px-4 py-2 text-sm hover:opacity-90"
          >
            + Nouveau RDV
          </Link>
        </div>
      </div>

      {/* KPIs principaux */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi
          label="CA réalisé (ce mois)"
          value={formatPrice(s.kpis.revenueThisMonth)}
          accent
        />
        <Kpi
          label="CA prévisionnel"
          value={formatPrice(s.kpis.revenueForecast)}
        />
        <Kpi label="RDV ce mois" value={String(s.kpis.bookingsThisMonth)} />
        <Kpi label="Panier moyen" value={formatPrice(s.kpis.avgTicket)} />
      </div>

      {/* KPIs secondaires */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi label="Clients" value={String(s.kpis.totalClients)} small />
        <Kpi
          label="Nouveaux (ce mois)"
          value={String(s.kpis.newClientsThisMonth)}
          small
        />
        <Kpi
          label="Taux d'absence"
          value={`${s.kpis.noShowRate.toFixed(0)} %`}
          small
        />
        <Kpi
          label="Total RDV"
          value={String(s.kpis.totalBookings)}
          small
        />
      </div>

      {/* CA par mois */}
      <Card title="Chiffre d'affaires — 6 derniers mois">
        <BarChart
          data={s.months.map((m) => ({
            label: m.label,
            values: [m.done, m.forecast],
          }))}
          seriesColors={["#2a78b7", "#9bc4e6"]}
          seriesNames={["Réalisé", "Prévisionnel"]}
          formatValue={formatPrice}
          height={220}
        />
      </Card>

      {/* Répartitions */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card title="Répartition par statut">
          <DonutChart
            centerValue={String(s.kpis.totalBookings)}
            centerLabel="RDV"
            data={s.statusBreakdown.map((b) => ({
              label: STATUS_META[b.status]?.label ?? b.status,
              value: b.count,
              color: STATUS_META[b.status]?.color ?? "#9aa3ad",
            }))}
          />
        </Card>
        <Card title="Par gabarit de véhicule">
          <DonutChart
            data={s.byCategory.map((c, i) => ({
              label: c.label,
              value: c.count,
              color: CHART_PALETTE[i % CHART_PALETTE.length],
            }))}
          />
        </Card>
      </div>

      {/* Services & clients */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card title="Prestations (chiffre d'affaires)">
          {s.byService.length ? (
            <HBarList
              data={s.byService.slice(0, 6).map((sv) => ({
                label: sv.name,
                value: sv.revenue,
                sub: `${sv.count} RDV`,
              }))}
              formatValue={formatPrice}
            />
          ) : (
            <Empty />
          )}
        </Card>
        <Card title="Meilleurs clients">
          {s.topClients.length ? (
            <HBarList
              color="#2b2e33"
              data={s.topClients.map((c) => ({
                label: c.name,
                value: c.revenue,
                sub: `${c.visits} visite${c.visits > 1 ? "s" : ""}`,
              }))}
              formatValue={formatPrice}
            />
          ) : (
            <Empty />
          )}
        </Card>
      </div>

      {/* Charge à venir + factures */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card title="Charge des 7 prochains jours">
          <BarChart
            data={s.upcoming7.map((d) => ({ label: d.label, values: [d.count] }))}
            seriesColors={["#2a78b7"]}
            formatValue={(n) => `${n} RDV`}
            height={180}
          />
        </Card>
        <Card title="Factures">
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#eaf5ee] p-5">
              <div className="text-sm text-muted">Encaissé</div>
              <div className="text-2xl font-bold text-success mt-1">
                {formatPrice(s.invoices.paid)}
              </div>
            </div>
            <div className="rounded-xl bg-accent-soft p-5">
              <div className="text-sm text-muted">En attente</div>
              <div className="text-2xl font-bold text-accent mt-1">
                {formatPrice(s.invoices.due)}
              </div>
            </div>
          </div>
          <Link
            href="/admin/factures"
            className="inline-block mt-4 text-sm font-medium text-primary hover:text-accent"
          >
            Voir toutes les factures ({s.invoices.count}) →
          </Link>
        </Card>
      </div>
    </div>
  );
}

function Kpi({
  label,
  value,
  accent,
  small,
}: {
  label: string;
  value: string;
  accent?: boolean;
  small?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl shadow-sm p-5 ${
        accent ? "bg-accent text-accent-fg" : "bg-card"
      }`}
    >
      <div className={`text-sm ${accent ? "text-white/80" : "text-muted"}`}>
        {label}
      </div>
      <div className={`font-bold mt-1 ${small ? "text-xl" : "text-2xl"}`}>
        {value}
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-card rounded-2xl shadow-sm p-6">
      <h2 className="font-semibold mb-4">{title}</h2>
      {children}
    </div>
  );
}

function Empty() {
  return <p className="text-sm text-muted">Pas encore de données.</p>;
}
