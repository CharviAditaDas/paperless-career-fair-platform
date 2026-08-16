import "server-only";
import { headers } from "next/headers";
import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import type { SessionPayload } from "@/lib/session";

export type AuditAction =
  | "user.registered"
  | "user.signed_in"
  | "user.signed_out"
  | "user.role_changed"
  | "profile.updated"
  | "resume.uploaded"
  | "candidate.accessed"
  | "candidate.lookup_failed"
  | "interaction.created"
  | "interaction.status_changed"
  | "interaction.favorited"
  | "note.created"
  | "note.deleted"
  | "event.created"
  | "event.updated"
  | "event.published"
  | "event.archived"
  | "registration.created"
  | "checkin.recorded"
  | "employer.created"
  | "report.exported";

export async function clientIp(): Promise<string | null> {
  try {
    const h = await headers();
    const fwd = h.get("x-forwarded-for");
    return fwd ? fwd.split(",")[0]!.trim() : h.get("x-real-ip");
  } catch {
    return null;
  }
}

/**
 * Records who did what to which entity. Deliberately stores a short summary
 * rather than payloads, so the trail never becomes a second copy of the data.
 */
export async function recordAudit(opts: {
  actor?: SessionPayload | null;
  action: AuditAction;
  entityType: string;
  entityId?: string | null;
  summary?: string;
}) {
  try {
    await db.insert(auditLogs).values({
      actorId: opts.actor?.sub ?? null,
      actorEmail: opts.actor?.email ?? null,
      action: opts.action,
      entityType: opts.entityType,
      entityId: opts.entityId ?? null,
      summary: opts.summary?.slice(0, 300) ?? null,
      ipAddress: await clientIp(),
    });
  } catch (err) {
    // Auditing must never break the user-facing operation.
    console.error("[audit] failed to record", opts.action, err);
  }
}
