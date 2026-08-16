import "server-only";
import { and, asc, desc, eq, ilike, inArray, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import {
  candidateInteractions,
  recruiterNotes,
  studentProfiles,
  users,
  type InteractionStatus,
} from "@/db/schema";

export type PipelineFilters = {
  recruiterId: string;
  eventId?: string;
  q?: string;
  status?: InteractionStatus;
  favoritesOnly?: boolean;
  program?: string;
  skill?: string;
  page?: number;
  perPage?: number;
};

/**
 * Server-side filtering and pagination. The candidate set is never shipped to
 * the browser for client-side searching.
 */
export async function queryPipeline(f: PipelineFilters) {
  const perPage = Math.min(Math.max(f.perPage ?? 20, 5), 100);
  const page = Math.max(f.page ?? 1, 1);

  const clauses: SQL[] = [eq(candidateInteractions.recruiterId, f.recruiterId)];
  if (f.eventId) clauses.push(eq(candidateInteractions.eventId, f.eventId));
  if (f.status) clauses.push(eq(candidateInteractions.status, f.status));
  if (f.favoritesOnly) clauses.push(eq(candidateInteractions.isFavorite, true));
  if (f.program) clauses.push(ilike(studentProfiles.program, `%${f.program}%`));

  if (f.q) {
    const term = `%${f.q}%`;
    const match = or(
      ilike(users.firstName, term),
      ilike(users.lastName, term),
      ilike(studentProfiles.candidateCode, term),
      ilike(sql`${users.firstName} || ' ' || ${users.lastName}`, term),
    );
    if (match) clauses.push(match);
  }

  if (f.skill) {
    clauses.push(
      sql`exists (
        select 1 from student_skills ss
        join skills sk on sk.id = ss.skill_id
        where ss.student_id = ${studentProfiles.id} and sk.name ilike ${`%${f.skill}%`}
      )`,
    );
  }

  const where = and(...clauses);

  const [countRow] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(candidateInteractions)
    .innerJoin(studentProfiles, eq(candidateInteractions.studentId, studentProfiles.id))
    .innerJoin(users, eq(studentProfiles.userId, users.id))
    .where(where);

  const rows = await db
    .select({
      interactionId: candidateInteractions.id,
      status: candidateInteractions.status,
      isFavorite: candidateInteractions.isFavorite,
      lastInteractionAt: candidateInteractions.lastInteractionAt,
      viewCount: candidateInteractions.viewCount,
      eventId: candidateInteractions.eventId,
      code: studentProfiles.candidateCode,
      program: studentProfiles.program,
      degree: studentProfiles.degree,
      graduationYear: studentProfiles.graduationYear,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
      noteCount: sql<number>`(
        select count(*)::int from recruiter_notes rn
        where rn.interaction_id = ${candidateInteractions.id} and rn.deleted_at is null
      )`,
    })
    .from(candidateInteractions)
    .innerJoin(studentProfiles, eq(candidateInteractions.studentId, studentProfiles.id))
    .innerJoin(users, eq(studentProfiles.userId, users.id))
    .where(where)
    .orderBy(desc(candidateInteractions.lastInteractionAt))
    .limit(perPage)
    .offset((page - 1) * perPage);

  const total = countRow?.n ?? 0;
  return { rows, total, page, perPage, pageCount: Math.max(1, Math.ceil(total / perPage)) };
}

/** Distinct programmes present in this recruiter's pipeline, for the filter menu. */
export async function pipelinePrograms(recruiterId: string, eventId?: string) {
  const clauses: SQL[] = [eq(candidateInteractions.recruiterId, recruiterId)];
  if (eventId) clauses.push(eq(candidateInteractions.eventId, eventId));
  const rows = await db
    .selectDistinct({ program: studentProfiles.program })
    .from(candidateInteractions)
    .innerJoin(studentProfiles, eq(candidateInteractions.studentId, studentProfiles.id))
    .where(and(...clauses))
    .orderBy(asc(studentProfiles.program));
  return rows.map((r) => r.program).filter((p): p is string => Boolean(p));
}
