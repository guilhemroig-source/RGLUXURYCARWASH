import crypto from "crypto";
import { db } from "@/lib/db";

const SECRET = process.env.AUTH_SECRET ?? "rg-analytics";
const DAY = 24 * 60 * 60 * 1000;

// Identifiant visiteur anonyme, non réversible, qui change chaque jour
// (impossible de suivre quelqu'un sur la durée → pas de cookie, RGPD-friendly).
function visitorHash(ip: string, ua: string): string {
  const daySalt = new Date().toISOString().slice(0, 10);
  return crypto
    .createHash("sha256")
    .update(`${daySalt}|${SECRET}|${ip}|${ua}`)
    .digest("hex")
    .slice(0, 32);
}

/** Enregistre une page vue (appelé par /api/pv). */
export async function recordPageView(input: {
  path: string;
  referrer?: string | null;
  ip: string;
  ua: string;
}): Promise<void> {
  const path = (input.path || "/").slice(0, 200);
  // On ne trace pas les zones privées
  if (/^\/(admin|espace|login|api)(\/|$)/.test(path)) return;

  let ref: string | null = null;
  if (input.referrer) {
    try {
      const host = new URL(input.referrer).host;
      if (
        host &&
        !host.includes("rgluxurycarwash") &&
        !host.includes("localhost") &&
        !host.includes("railway.app")
      ) {
        ref = host.replace(/^www\./, "").slice(0, 120);
      }
    } catch {}
  }
  const device = /Mobi|Android|iPhone|iPad|iPod/i.test(input.ua)
    ? "mobile"
    : "desktop";

  await db.pageView.create({
    data: { path, referrer: ref, visitorHash: visitorHash(input.ip, input.ua), device },
  });
}

export type AnalyticsStats = {
  views: { today: number; d7: number; d30: number };
  visitors: { today: number; d7: number; d30: number };
  byDay: { date: string; views: number; visitors: number }[];
  topPages: { path: string; views: number }[];
  topReferrers: { referrer: string; views: number }[];
  devices: { mobile: number; desktop: number };
  totalViews: number;
};

async function uniqueVisitors(gte: Date): Promise<number> {
  const rows = await db.pageView.findMany({
    where: { createdAt: { gte } },
    distinct: ["visitorHash"],
    select: { visitorHash: true },
  });
  return rows.length;
}

export async function getAnalytics(now = new Date()): Promise<AnalyticsStats> {
  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);
  const d7 = new Date(now.getTime() - 7 * DAY);
  const d30 = new Date(now.getTime() - 30 * DAY);
  const since14 = new Date(now.getTime() - 13 * DAY);
  since14.setHours(0, 0, 0, 0);

  const [vToday, v7, v30, uToday, u7, u30, totalViews] = await Promise.all([
    db.pageView.count({ where: { createdAt: { gte: todayStart } } }),
    db.pageView.count({ where: { createdAt: { gte: d7 } } }),
    db.pageView.count({ where: { createdAt: { gte: d30 } } }),
    uniqueVisitors(todayStart),
    uniqueVisitors(d7),
    uniqueVisitors(d30),
    db.pageView.count(),
  ]);

  const topPagesRaw = await db.pageView.groupBy({
    by: ["path"],
    where: { createdAt: { gte: d30 } },
    _count: { path: true },
    orderBy: { _count: { path: "desc" } },
    take: 8,
  });
  const topRefRaw = await db.pageView.groupBy({
    by: ["referrer"],
    where: { createdAt: { gte: d30 }, referrer: { not: null } },
    _count: { referrer: true },
    orderBy: { _count: { referrer: "desc" } },
    take: 6,
  });
  const devRaw = await db.pageView.groupBy({
    by: ["device"],
    where: { createdAt: { gte: d30 } },
    _count: { device: true },
  });

  const dayRows = await db.$queryRaw<
    { day: Date; views: bigint; visitors: bigint }[]
  >`SELECT date_trunc('day', "createdAt") AS day, COUNT(*) AS views, COUNT(DISTINCT "visitorHash") AS visitors
     FROM "PageView" WHERE "createdAt" >= ${since14}
     GROUP BY 1 ORDER BY 1`;

  // Complète les jours sans visite
  const byDayMap = new Map(
    dayRows.map((r) => [
      new Date(r.day).toISOString().slice(0, 10),
      { views: Number(r.views), visitors: Number(r.visitors) },
    ]),
  );
  const byDay: AnalyticsStats["byDay"] = [];
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now.getTime() - i * DAY);
    const key = d.toISOString().slice(0, 10);
    const v = byDayMap.get(key) ?? { views: 0, visitors: 0 };
    byDay.push({ date: key, views: v.views, visitors: v.visitors });
  }

  const devices = { mobile: 0, desktop: 0 };
  for (const d of devRaw) {
    if (d.device === "mobile") devices.mobile = d._count.device;
    else devices.desktop += d._count.device;
  }

  return {
    views: { today: vToday, d7: v7, d30: v30 },
    visitors: { today: uToday, d7: u7, d30: u30 },
    byDay,
    topPages: topPagesRaw.map((p) => ({ path: p.path, views: p._count.path })),
    topReferrers: topRefRaw.map((r) => ({
      referrer: r.referrer as string,
      views: r._count.referrer,
    })),
    devices,
    totalViews,
  };
}
