import { NextResponse } from "next/server";
import { verifyToken, setMemberSession } from "@/lib/member";

// Lien magique : valide le token, ouvre la session membre, redirige.
export async function GET(request: Request) {
  const url = new URL(request.url);
  const token = url.searchParams.get("token") ?? "";
  const cid = verifyToken(token);

  if (!cid) {
    return NextResponse.redirect(new URL("/espace?error=lien", request.url));
  }

  await setMemberSession(cid);
  return NextResponse.redirect(new URL("/espace/mes-rendez-vous", request.url));
}
