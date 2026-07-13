// Graphiques en SVG pur (server components, sans dépendance)

export const CHART_PALETTE = [
  "#2a78b7", // bleu marque
  "#5aa0da",
  "#1f5e92",
  "#9bc4e6",
  "#2b2e33",
  "#7d8590",
];

// ---------- Barres verticales (une ou deux séries) ----------
type Series = { label: string; values: number[] };

export function BarChart({
  data,
  seriesColors,
  seriesNames,
  formatValue = (n) => String(n),
  height = 200,
}: {
  data: Series[];
  seriesColors: string[];
  seriesNames?: string[];
  formatValue?: (n: number) => string;
  height?: number;
}) {
  const W = 560;
  const H = height;
  const padX = 8;
  const padBottom = 26;
  const padTop = 10;
  const max = Math.max(1, ...data.flatMap((d) => d.values));
  const groupW = (W - padX * 2) / data.length;
  const nSeries = data[0]?.values.length ?? 1;
  const barGap = 4;
  const barW = (groupW * 0.62) / nSeries;
  const chartH = H - padBottom - padTop;

  return (
    <div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        style={{ height: "auto" }}
        role="img"
      >
        {/* lignes de grille */}
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padTop + chartH * (1 - t);
          return (
            <line
              key={t}
              x1={padX}
              x2={W - padX}
              y1={y}
              y2={y}
              stroke="#e5e9ee"
              strokeWidth={1}
            />
          );
        })}
        {data.map((group, gi) => {
          const gx = padX + groupW * gi;
          const totalBarsW = barW * nSeries + barGap * (nSeries - 1);
          const startX = gx + (groupW - totalBarsW) / 2;
          return (
            <g key={gi}>
              {group.values.map((v, si) => {
                const h = (v / max) * chartH;
                const x = startX + si * (barW + barGap);
                const y = padTop + chartH - h;
                return (
                  <rect
                    key={si}
                    x={x}
                    y={y}
                    width={barW}
                    height={Math.max(0, h)}
                    rx={3}
                    fill={seriesColors[si]}
                  >
                    <title>{`${group.label}: ${formatValue(v)}`}</title>
                  </rect>
                );
              })}
              <text
                x={gx + groupW / 2}
                y={H - 8}
                textAnchor="middle"
                fontSize="11"
                fill="#6b7280"
              >
                {group.label}
              </text>
            </g>
          );
        })}
      </svg>
      {seriesNames && (
        <div className="flex gap-4 mt-2 text-xs text-muted justify-center">
          {seriesNames.map((n, i) => (
            <span key={n} className="flex items-center gap-1.5">
              <span
                className="inline-block w-3 h-3 rounded-sm"
                style={{ background: seriesColors[i] }}
              />
              {n}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- Donut ----------
function polar(cx: number, cy: number, r: number, angle: number) {
  const a = (angle - 90) * (Math.PI / 180);
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
}

function arcPath(
  cx: number,
  cy: number,
  rOuter: number,
  rInner: number,
  start: number,
  end: number,
) {
  const large = end - start > 180 ? 1 : 0;
  const p1 = polar(cx, cy, rOuter, end);
  const p2 = polar(cx, cy, rOuter, start);
  const p3 = polar(cx, cy, rInner, start);
  const p4 = polar(cx, cy, rInner, end);
  return [
    `M ${p1.x} ${p1.y}`,
    `A ${rOuter} ${rOuter} 0 ${large} 0 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${rInner} ${rInner} 0 ${large} 1 ${p4.x} ${p4.y}`,
    "Z",
  ].join(" ");
}

export function DonutChart({
  data,
  centerLabel,
  centerValue,
}: {
  data: { label: string; value: number; color: string }[];
  centerLabel?: string;
  centerValue?: string;
}) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const size = 180;
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = 84;
  const rInner = 56;
  let angle = 0;

  return (
    <div className="flex items-center gap-6 flex-wrap">
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img">
        {total === 0 ? (
          <circle cx={cx} cy={cy} r={(rOuter + rInner) / 2} fill="none" stroke="#e5e9ee" strokeWidth={rOuter - rInner} />
        ) : (
          data.map((d, i) => {
            if (d.value === 0) return null;
            const sweep = (d.value / total) * 360;
            const start = angle;
            const end = angle + sweep;
            angle = end;
            return (
              <path key={i} d={arcPath(cx, cy, rOuter, rInner, start, end)} fill={d.color}>
                <title>{`${d.label}: ${d.value}`}</title>
              </path>
            );
          })
        )}
        {centerValue && (
          <text x={cx} y={cy - 2} textAnchor="middle" fontSize="22" fontWeight="700" fill="#20242b">
            {centerValue}
          </text>
        )}
        {centerLabel && (
          <text x={cx} y={cy + 16} textAnchor="middle" fontSize="11" fill="#6b7280">
            {centerLabel}
          </text>
        )}
      </svg>
      <ul className="space-y-1.5 text-sm">
        {data.map((d) => (
          <li key={d.label} className="flex items-center gap-2">
            <span className="inline-block w-3 h-3 rounded-sm" style={{ background: d.color }} />
            <span className="text-muted">{d.label}</span>
            <span className="font-semibold ml-auto pl-3">{d.value}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- Barres horizontales (listes) ----------
export function HBarList({
  data,
  color = "#2a78b7",
  formatValue = (n) => String(n),
}: {
  data: { label: string; value: number; sub?: string }[];
  color?: string;
  formatValue?: (n: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.label}>
          <div className="flex justify-between text-sm mb-1">
            <span className="font-medium truncate">{d.label}</span>
            <span className="text-muted whitespace-nowrap pl-2">
              {d.sub ? `${d.sub} · ` : ""}
              {formatValue(d.value)}
            </span>
          </div>
          <div className="h-2 rounded-full bg-muted-bg overflow-hidden">
            <div
              className="h-full rounded-full"
              style={{ width: `${(d.value / max) * 100}%`, background: color }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
