import { NextResponse } from "next/server";
import { z } from "zod";
import { authorize } from "@/lib/auth";
import { lookupCandidate } from "@/lib/candidate-lookup";
import { listRecruiterEvents, resolveEvent } from "@/lib/events";

const bodySchema = z.object({
  code: z.string().min(1).max(24),
  eventId: z.string().min(1).max(64).optional(),
});

export async function POST(req: Request) {
  const auth = await authorize("RECRUITER");
  if (!auth.ok) {
    return NextResponse.json(
      {
        ok: false,
        kind: auth.status === 401 ? "UNAUTHENTICATED" : "FORBIDDEN",
        message:
          auth.status === 401
            ? "Your session has expired. Sign in again to keep looking up candidates."
            : "Candidate lookup is available to recruiter accounts.",
      },
      { status: auth.status },
    );
  }

  let payload: unknown;
  try {
    payload = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, kind: "INVALID", message: "We couldn't read that request." },
      { status: 400 },
    );
  }

  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, kind: "INVALID", message: "Enter a six-character candidate code." },
      { status: 400 },
    );
  }

  // The requested event is validated against the recruiter's own assignments,
  // so a forged eventId cannot widen access.
  const events = await listRecruiterEvents(auth.session.pid!);
  const active = resolveEvent(events, parsed.data.eventId);

  const result = await lookupCandidate({
    session: auth.session,
    rawCode: parsed.data.code,
    eventId: active?.id ?? null,
  });

  if (!result.ok) {
    const status =
      result.kind === "RATE_LIMITED"
        ? 429
        : result.kind === "FORBIDDEN"
          ? 403
          : result.kind === "NOT_FOUND"
            ? 404
            : 400;
    return NextResponse.json(result, {
      status,
      headers:
        result.kind === "RATE_LIMITED"
          ? { "Retry-After": String(result.retryAfterSeconds) }
          : undefined,
    });
  }

  return NextResponse.json({ ok: true, code: result.code, isFirstView: result.isFirstView });
}
