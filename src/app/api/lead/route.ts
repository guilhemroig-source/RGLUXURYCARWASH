import { NextResponse } from "next/server";
import { captureLeadAndNotifyOwner } from "@/lib/leads";

// Reçoit les coordonnées d'un prospect qui quitte la réservation (sendBeacon).
// Capture le prospect et notifie le commerce par email.
export async function POST(request: Request) {
  try {
    // sendBeacon envoie un corps en text/plain : on lit puis on parse.
    const raw = await request.text();
    if (!raw) return NextResponse.json({ ok: false }, { status: 400 });

    const data = JSON.parse(raw) as {
      firstName?: string;
      lastName?: string;
      phone?: string;
      email?: string;
      serviceName?: string | null;
      categoryLabel?: string | null;
      startISO?: string | null;
    };

    if (!data.email || !data.firstName) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    await captureLeadAndNotifyOwner({
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      email: data.email,
      serviceName: data.serviceName ?? null,
      categoryLabel: data.categoryLabel ?? null,
      startISO: data.startISO ?? null,
      step: 4,
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
