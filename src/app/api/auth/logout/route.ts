import { NextResponse } from "next/server";
import { destroySessionCookie } from "@/lib/session";
import { getSession } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";

export async function POST() {
  const session = await getSession();
  if (session) {
    await recordAudit({
      actor: session,
      action: "user.signed_out",
      entityType: "user",
      entityId: session.sub,
    });
  }
  await destroySessionCookie();
  return NextResponse.json({ ok: true });
}
