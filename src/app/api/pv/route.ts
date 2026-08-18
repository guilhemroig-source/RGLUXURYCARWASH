import { NextResponse } from "next/server";
import { recordPageView } from "@/lib/analytics";

// Reçoit une page vue (sendBeacon depuis le tracker client). Sans cookie.
export async function POST(request: Request) {
  try {
    const raw = await request.text();
    const data = raw ? (JSON.parse(raw) as { path?: string; referrer?: string }) : {};
    if (!data.path) return NextResponse.json({ ok: false }, { status: 400 });

    const ip =
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "0.0.0.0";
    const ua = request.headers.get("user-agent") ?? "";

    await recordPageView({ path: data.path, referrer: data.referrer ?? null, ip, ua });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
