import "server-only";
import { and, asc, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  careerEvents,
  employerEvents,
  recruiterEvents,
  type CareerEvent,
} from "@/db/schema";

/**
 * Nearly every screen is scoped to one career fair. This module resolves which
 * fair the current user is looking at, so no query ever accidentally mixes
 * historical events into a live dashboard.
 */

export type EventOption = Pick<CareerEvent, "id" | "name" | "slug" | "startsAt" | "endsAt" | "status" | "venue">;

const eventCols = {
  id: careerEvents.id,
  name: careerEvents.name,
  slug: careerEvents.slug,
  startsAt: careerEvents.startsAt,
  endsAt: careerEvents.endsAt,
  status: careerEvents.status,
  venue: careerEvents.venue,
};

/** All events an administrator may act on, newest first. */
export async function listAdminEvents(): Promise<EventOption[]> {
  return db
    .select(eventCols)
    .from(careerEvents)
    .where(isNull(careerEvents.deletedAt))
    .orderBy(desc(careerEvents.startsAt));
}

/** Published events a candidate can see. */
export async function listPublishedEvents(): Promise<EventOption[]> {
  return db
    .select(eventCols)
    .from(careerEvents)
    .where(and(isNull(careerEvents.deletedAt), eq(careerEvents.status, "PUBLISHED")))
    .orderBy(asc(careerEvents.startsAt));
}

/** Events this recruiter is personally assigned to. */
export async function listRecruiterEvents(recruiterId: string): Promise<EventOption[]> {
  return db
    .select(eventCols)
    .from(recruiterEvents)
    .innerJoin(careerEvents, eq(recruiterEvents.eventId, careerEvents.id))
    .where(and(eq(recruiterEvents.recruiterId, recruiterId), isNull(careerEvents.deletedAt)))
    .orderBy(desc(careerEvents.startsAt));
}

/**
 * Picks the fair to show by default: the one running right now, else the next
 * upcoming one, else the most recent past one.
 */
export function pickDefaultEvent(events: EventOption[]): EventOption | null {
  if (events.length === 0) return null;
  const now = Date.now();
  const live = events.find(
    (e) => new Date(e.startsAt).getTime() <= now && new Date(e.endsAt).getTime() >= now,
  );
  if (live) return live;
  const upcoming = [...events]
    .filter((e) => new Date(e.startsAt).getTime() > now)
    .sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt))[0];
  if (upcoming) return upcoming;
  return [...events].sort((a, b) => +new Date(b.startsAt) - +new Date(a.startsAt))[0] ?? null;
}

/** Resolves `?event=` against the caller's permitted set — never trusts it blindly. */
export function resolveEvent(events: EventOption[], requestedId?: string): EventOption | null {
  if (requestedId) {
    const match = events.find((e) => e.id === requestedId);
    if (match) return match;
  }
  return pickDefaultEvent(events);
}

export function eventPhase(e: Pick<CareerEvent, "startsAt" | "endsAt">) {
  const now = Date.now();
  if (now < new Date(e.startsAt).getTime()) return "upcoming" as const;
  if (now > new Date(e.endsAt).getTime()) return "closed" as const;
  return "live" as const;
}

export function registrationOpen(e: Pick<CareerEvent, "registrationOpensAt" | "registrationClosesAt">) {
  const now = Date.now();
  return (
    now >= new Date(e.registrationOpensAt).getTime() &&
    now <= new Date(e.registrationClosesAt).getTime()
  );
}

/** Employers with a booth at a given fair. */
export async function employersAtEvent(eventId: string) {
  return db.query.employerEvents.findMany({
    where: eq(employerEvents.eventId, eventId),
    with: { employer: true },
    orderBy: asc(employerEvents.boothNumber),
  });
}

/** Does this employer have a booth at this fair? Gates candidate access. */
export async function employerAttendsEvent(employerId: string, eventId: string) {
  const [row] = await db
    .select({ n: sql<number>`1` })
    .from(employerEvents)
    .where(and(eq(employerEvents.employerId, employerId), eq(employerEvents.eventId, eventId)))
    .limit(1);
  return Boolean(row);
}

export async function eventsByIds(ids: string[]): Promise<EventOption[]> {
  if (ids.length === 0) return [];
  return db.select(eventCols).from(careerEvents).where(inArray(careerEvents.id, ids));
}

export async function upcomingPublishedCount() {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(careerEvents)
    .where(
      and(
        eq(careerEvents.status, "PUBLISHED"),
        isNull(careerEvents.deletedAt),
        gte(careerEvents.endsAt, new Date()),
      ),
    );
  return row?.n ?? 0;
}
