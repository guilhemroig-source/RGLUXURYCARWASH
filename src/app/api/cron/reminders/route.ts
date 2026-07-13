import { NextResponse } from "next/server";
import {
  runReminders,
  runAppointmentReminders,
  runAbandonedLeadReminders,
} from "@/lib/reminders";

// Endpoint à appeler par un cron (ex. quotidien) :
//   GET /api/cron/reminders?token=XXXX   ou header  x-cron-secret: XXXX
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "CRON_SECRET non configuré." },
      { status: 503 },
    );
  }

  const url = new URL(request.url);
  const token =
    url.searchParams.get("token") ?? request.headers.get("x-cron-secret");
  if (token !== secret) {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }

  const appointment = await runAppointmentReminders();
  const reengagement = await runReminders();
  const abandoned = await runAbandonedLeadReminders();
  return NextResponse.json({ ok: true, appointment, reengagement, abandoned });
}
