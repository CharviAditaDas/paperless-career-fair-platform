import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  candidateInteractions,
  careerEvents,
  checkIns,
  employerEvents,
  employers,
  eventRegistrations,
  recruiterEvents,
  recruiterProfiles,
  studentProfiles,
  users,
  type InteractionStatus,
} from "@/db/schema";

/**
 * Every figure below is computed from the interaction spine and scoped to one
 * event id, so a live dashboard can never quietly include a previous fair.
 */

export async function eventHeadline(eventId: string) {
  const [registered] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(eventRegistrations)
    .where(and(eq(eventRegistrations.eventId, eventId), isNull(eventRegistrations.cancelledAt)));

  const [checked] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(checkIns)
    .where(eq(checkIns.eventId, eventId));

  const [emp] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(employerEvents)
    .where(eq(employerEvents.eventId, eventId));

  const [rec] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(recruiterEvents)
    .where(eq(recruiterEvents.eventId, eventId));

  const [inter] = await db
    .select({
      interactions: sql<number>`count(*)::int`,
      views: sql<number>`coalesce(sum(${candidateInteractions.viewCount}),0)::int`,
      favorites: sql<number>`count(*) filter (where ${candidateInteractions.isFavorite})::int`,
      shortlisted: sql<number>`count(*) filter (where ${candidateInteractions.status} in ('SHORTLISTED','INTERVIEW','OFFER','HIRED'))::int`,
      candidatesMet: sql<number>`count(distinct ${candidateInteractions.studentId})::int`,
      offers: sql<number>`count(*) filter (where ${candidateInteractions.status} in ('OFFER','HIRED'))::int`,
    })
    .from(candidateInteractions)
    .where(eq(candidateInteractions.eventId, eventId));

  const [totalStudents] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(studentProfiles)
    .where(isNull(studentProfiles.deletedAt));

  return {
    totalStudents: totalStudents?.n ?? 0,
    registered: registered?.n ?? 0,
    checkedIn: checked?.n ?? 0,
    employers: emp?.n ?? 0,
    recruiters: rec?.n ?? 0,
    interactions: inter?.interactions ?? 0,
    views: inter?.views ?? 0,
    favorites: inter?.favorites ?? 0,
    shortlisted: inter?.shortlisted ?? 0,
    candidatesMet: inter?.candidatesMet ?? 0,
    offers: inter?.offers ?? 0,
  };
}

export async function statusDistribution(eventId: string) {
  const rows = await db
    .select({
      status: candidateInteractions.status,
      n: sql<number>`count(*)::int`,
    })
    .from(candidateInteractions)
    .where(eq(candidateInteractions.eventId, eventId))
    .groupBy(candidateInteractions.status);
  return rows as { status: InteractionStatus; n: number }[];
}

export async function employerEngagement(eventId: string, limit = 10) {
  return db
    .select({
      employerId: employers.id,
      name: employers.name,
      industry: employers.industry,
      candidates: sql<number>`count(distinct ${candidateInteractions.studentId})::int`,
      shortlisted: sql<number>`count(*) filter (where ${candidateInteractions.status} in ('SHORTLISTED','INTERVIEW','OFFER','HIRED'))::int`,
      favorites: sql<number>`count(*) filter (where ${candidateInteractions.isFavorite})::int`,
    })
    .from(candidateInteractions)
    .innerJoin(employers, eq(candidateInteractions.employerId, employers.id))
    .where(eq(candidateInteractions.eventId, eventId))
    .groupBy(employers.id, employers.name, employers.industry)
    .orderBy(desc(sql`count(distinct ${candidateInteractions.studentId})`))
    .limit(limit);
}

export async function recruiterActivity(eventId: string, limit = 10) {
  return db
    .select({
      recruiterId: recruiterProfiles.id,
      firstName: users.firstName,
      lastName: users.lastName,
      employer: employers.name,
      candidates: sql<number>`count(distinct ${candidateInteractions.studentId})::int`,
      shortlisted: sql<number>`count(*) filter (where ${candidateInteractions.status} in ('SHORTLISTED','INTERVIEW','OFFER','HIRED'))::int`,
    })
    .from(candidateInteractions)
    .innerJoin(recruiterProfiles, eq(candidateInteractions.recruiterId, recruiterProfiles.id))
    .innerJoin(users, eq(recruiterProfiles.userId, users.id))
    .innerJoin(employers, eq(recruiterProfiles.employerId, employers.id))
    .where(eq(candidateInteractions.eventId, eventId))
    .groupBy(recruiterProfiles.id, users.firstName, users.lastName, employers.name)
    .orderBy(desc(sql`count(distinct ${candidateInteractions.studentId})`))
    .limit(limit);
}

/** Hour-by-hour interaction volume across the day of the fair. */
export async function activityByHour(eventId: string) {
  const rows = await db
    .select({
      hour: sql<string>`to_char(date_trunc('hour', ${candidateInteractions.firstViewedAt}), 'HH24:00')`,
      bucket: sql<Date>`date_trunc('hour', ${candidateInteractions.firstViewedAt})`,
      n: sql<number>`count(*)::int`,
    })
    .from(candidateInteractions)
    .where(eq(candidateInteractions.eventId, eventId))
    .groupBy(sql`date_trunc('hour', ${candidateInteractions.firstViewedAt})`)
    .orderBy(sql`date_trunc('hour', ${candidateInteractions.firstViewedAt})`);
  return rows.map((r) => ({ label: r.hour, value: r.n }));
}

/** Registrations accumulated per day since the fair opened for sign-up. */
export async function registrationTrend(eventId: string) {
  const rows = await db
    .select({
      day: sql<string>`to_char(date_trunc('day', ${eventRegistrations.registeredAt}), 'DD Mon')`,
      bucket: sql<Date>`date_trunc('day', ${eventRegistrations.registeredAt})`,
      n: sql<number>`count(*)::int`,
    })
    .from(eventRegistrations)
    .where(and(eq(eventRegistrations.eventId, eventId), isNull(eventRegistrations.cancelledAt)))
    .groupBy(sql`date_trunc('day', ${eventRegistrations.registeredAt})`)
    .orderBy(sql`date_trunc('day', ${eventRegistrations.registeredAt})`);

  let running = 0;
  return rows.map((r) => {
    running += r.n;
    return { label: r.day, value: running, daily: r.n };
  });
}

/** Candidates ranked by how many distinct employers opened their profile. */
export async function mostEngagedCandidates(eventId: string, limit = 8) {
  return db
    .select({
      code: studentProfiles.candidateCode,
      firstName: users.firstName,
      lastName: users.lastName,
      program: studentProfiles.program,
      employers: sql<number>`count(distinct ${candidateInteractions.employerId})::int`,
      shortlists: sql<number>`count(*) filter (where ${candidateInteractions.status} in ('SHORTLISTED','INTERVIEW','OFFER','HIRED'))::int`,
    })
    .from(candidateInteractions)
    .innerJoin(studentProfiles, eq(candidateInteractions.studentId, studentProfiles.id))
    .innerJoin(users, eq(studentProfiles.userId, users.id))
    .where(eq(candidateInteractions.eventId, eventId))
    .groupBy(studentProfiles.candidateCode, users.firstName, users.lastName, studentProfiles.program)
    .orderBy(desc(sql`count(distinct ${candidateInteractions.employerId})`))
    .limit(limit);
}
