import "server-only";
import { db } from "@/db";
import { candidateLookupLogs } from "@/db/schema";
import { and, eq, gte, sql } from "drizzle-orm";

/**
 * Database-backed limiter for candidate lookup.
 *
 * In-memory counters are useless on serverless platforms because each instance
 * keeps its own state; a table gives one shared view of recruiter behaviour and
 * doubles as the enumeration-detection signal.
 */
export const LOOKUP_WINDOW_SECONDS = 60;
export const LOOKUP_MAX_PER_WINDOW = 30;
export const LOOKUP_MAX_FAILURES = 10;

export type LimitVerdict =
  | { allowed: true }
  | { allowed: false; reason: "rate" | "enumeration"; retryAfterSeconds: number };

export async function checkLookupLimit(userId: string): Promise<LimitVerdict> {
  const since = new Date(Date.now() - LOOKUP_WINDOW_SECONDS * 1000);

  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      failures: sql<number>`count(*) filter (where ${candidateLookupLogs.success} = false)::int`,
    })
    .from(candidateLookupLogs)
    .where(
      and(eq(candidateLookupLogs.userId, userId), gte(candidateLookupLogs.createdAt, since)),
    );

  const total = row?.total ?? 0;
  const failures = row?.failures ?? 0;

  if (failures >= LOOKUP_MAX_FAILURES) {
    return { allowed: false, reason: "enumeration", retryAfterSeconds: LOOKUP_WINDOW_SECONDS };
  }
  if (total >= LOOKUP_MAX_PER_WINDOW) {
    return { allowed: false, reason: "rate", retryAfterSeconds: LOOKUP_WINDOW_SECONDS };
  }
  return { allowed: true };
}

export async function recordLookupAttempt(opts: {
  userId: string;
  code: string;
  success: boolean;
  ipAddress?: string | null;
}) {
  await db.insert(candidateLookupLogs).values({
    userId: opts.userId,
    code: opts.code.slice(0, 6),
    success: opts.success,
    ipAddress: opts.ipAddress ?? null,
  });
}
