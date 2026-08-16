import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  candidateInteractions,
  eventRegistrations,
  studentProfiles,
  users,
} from "@/db/schema";
import { isValidCodeFormat, normaliseCode, describeCodeProblem } from "@/lib/code-format";
import { checkLookupLimit, recordLookupAttempt } from "@/lib/rate-limit";
import { employerAttendsEvent } from "@/lib/events";
import { recordAudit, clientIp } from "@/lib/audit";
import type { SessionPayload } from "@/lib/session";

/**
 * The candidate code is an *identifier*, not a credential. Possessing one grants
 * nothing on its own — the caller must be an authenticated recruiter whose
 * employer has a booth at the fair the candidate registered for.
 *
 * Failure results are deliberately coarse. "Not found" and "registered for a
 * different fair" both return NOT_FOUND, so the response cannot be used to
 * enumerate which codes exist.
 */

export type LookupFailure =
  | { ok: false; kind: "INVALID"; message: string }
  | { ok: false; kind: "NOT_FOUND"; message: string }
  | { ok: false; kind: "NO_EVENT"; message: string }
  | { ok: false; kind: "FORBIDDEN"; message: string }
  | { ok: false; kind: "RATE_LIMITED"; message: string; retryAfterSeconds: number };

export type LookupSuccess = {
  ok: true;
  code: string;
  studentId: string;
  interactionId: string;
  isFirstView: boolean;
};

export type LookupResult = LookupSuccess | LookupFailure;

const NOT_FOUND_MESSAGE =
  "No candidate at this fair is using that code. Ask them to read it out once more.";

export async function lookupCandidate(opts: {
  session: SessionPayload;
  rawCode: string;
  eventId: string | null;
}): Promise<LookupResult> {
  const { session, rawCode, eventId } = opts;

  if (session.role !== "RECRUITER" || !session.pid || !session.eid) {
    return { ok: false, kind: "FORBIDDEN", message: "Candidate lookup is for recruiter accounts." };
  }

  // 1–3. Normalise and validate before touching the database.
  const code = normaliseCode(rawCode);
  if (!isValidCodeFormat(code)) {
    return {
      ok: false,
      kind: "INVALID",
      message: describeCodeProblem(code) ?? "That doesn't look like a candidate code.",
    };
  }

  if (!eventId) {
    return {
      ok: false,
      kind: "NO_EVENT",
      message: "Select the fair you're recruiting at before looking up candidates.",
    };
  }

  // 4. Rate limit per recruiter, shared across serverless instances.
  const verdict = await checkLookupLimit(session.sub);
  if (!verdict.allowed) {
    return {
      ok: false,
      kind: "RATE_LIMITED",
      retryAfterSeconds: verdict.retryAfterSeconds,
      message:
        verdict.reason === "enumeration"
          ? "Too many codes didn't match. Lookup is paused for a minute — check the code with the candidate directly."
          : "You're looking up candidates faster than we allow. Try again in a moment.",
    };
  }

  const ip = await clientIp();

  // 5. Authorization: the employer must actually have a booth at this fair.
  const attends = await employerAttendsEvent(session.eid, eventId);
  if (!attends) {
    await recordLookupAttempt({ userId: session.sub, code, success: false, ipAddress: ip });
    return {
      ok: false,
      kind: "FORBIDDEN",
      message: "Your company isn't registered at this fair, so candidate profiles aren't available.",
    };
  }

  // 6–7. Single indexed query joining the uniqueness constraint to the
  // candidate's registration for this specific event.
  const [row] = await db
    .select({
      studentId: studentProfiles.id,
      userId: users.id,
      firstName: users.firstName,
      lastName: users.lastName,
    })
    .from(studentProfiles)
    .innerJoin(users, eq(studentProfiles.userId, users.id))
    .innerJoin(
      eventRegistrations,
      and(
        eq(eventRegistrations.studentId, studentProfiles.id),
        eq(eventRegistrations.eventId, eventId),
        sql`${eventRegistrations.cancelledAt} is null`,
      ),
    )
    .where(
      and(
        eq(studentProfiles.candidateCode, code),
        sql`${studentProfiles.deletedAt} is null`,
        eq(users.isActive, true),
      ),
    )
    .limit(1);

  if (!row) {
    await recordLookupAttempt({ userId: session.sub, code, success: false, ipAddress: ip });
    await recordAudit({
      actor: session,
      action: "candidate.lookup_failed",
      entityType: "candidate_code",
      entityId: code,
      summary: "Code did not resolve at the selected fair",
    });
    return { ok: false, kind: "NOT_FOUND", message: NOT_FOUND_MESSAGE };
  }

  await recordLookupAttempt({ userId: session.sub, code, success: true, ipAddress: ip });

  // 8. Record the interaction. The unique constraint on
  // (student, recruiter, event) makes re-lookups increment rather than duplicate.
  const [interaction] = await db
    .insert(candidateInteractions)
    .values({
      studentId: row.studentId,
      recruiterId: session.pid,
      employerId: session.eid,
      eventId,
      status: "VIEWED",
    })
    .onConflictDoUpdate({
      target: [
        candidateInteractions.studentId,
        candidateInteractions.recruiterId,
        candidateInteractions.eventId,
      ],
      set: {
        viewCount: sql`${candidateInteractions.viewCount} + 1`,
        lastInteractionAt: new Date(),
      },
    })
    .returning({ id: candidateInteractions.id, viewCount: candidateInteractions.viewCount });

  const isFirstView = (interaction?.viewCount ?? 1) === 1;

  await recordAudit({
    actor: session,
    action: isFirstView ? "interaction.created" : "candidate.accessed",
    entityType: "student_profile",
    entityId: row.studentId,
    summary: `Candidate ${code} opened at the booth`,
  });

  return {
    ok: true,
    code,
    studentId: row.studentId,
    interactionId: interaction!.id,
    isFirstView,
  };
}

/**
 * Loads exactly the fields a recruiter is entitled to see. Internal identifiers,
 * other employers' notes and administrative flags never enter this projection.
 */
export async function loadCandidateForRecruiter(studentId: string) {
  const profile = await db.query.studentProfiles.findFirst({
    where: eq(studentProfiles.id, studentId),
    with: {
      user: { columns: { firstName: true, lastName: true, email: true } },
      skills: { with: { skill: true } },
      educations: true,
      experiences: true,
      projects: true,
      certifications: true,
      resumes: true,
    },
  });
  if (!profile) return null;

  const currentResume = profile.resumes.find((r) => r.isCurrent) ?? profile.resumes[0] ?? null;

  return {
    id: profile.id,
    candidateCode: profile.candidateCode,
    firstName: profile.user.firstName,
    lastName: profile.user.lastName,
    email: profile.user.email,
    phone: profile.phone,
    location: profile.location,
    headline: profile.headline,
    summary: profile.summary,
    university: profile.university,
    degree: profile.degree,
    program: profile.program,
    specialization: profile.specialization,
    graduationYear: profile.graduationYear,
    cgpa: profile.cgpa,
    linkedinUrl: profile.linkedinUrl,
    githubUrl: profile.githubUrl,
    portfolioUrl: profile.portfolioUrl,
    openToRelocate: profile.openToRelocate,
    skills: profile.skills.map((s) => ({ name: s.skill.name, category: s.skill.category })),
    educations: profile.educations,
    experiences: profile.experiences,
    projects: profile.projects,
    certifications: profile.certifications,
    resume: currentResume
      ? { id: currentResume.id, filename: currentResume.filename, sizeBytes: currentResume.sizeBytes }
      : null,
  };
}

export type RecruiterCandidateView = NonNullable<
  Awaited<ReturnType<typeof loadCandidateForRecruiter>>
>;
