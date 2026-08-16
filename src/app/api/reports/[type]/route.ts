import { NextResponse } from "next/server";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  candidateInteractions,
  careerEvents,
  checkIns,
  employers,
  eventRegistrations,
  recruiterProfiles,
  studentProfiles,
  users,
  interactionStatusEnum,
  type InteractionStatus,
} from "@/db/schema";
import { authorize } from "@/lib/auth";
import { csvResponse, stampedName, toCsv } from "@/lib/csv";
import { recordAudit } from "@/lib/audit";
import { queryPipeline } from "@/lib/pipeline";
import { listRecruiterEvents, resolveEvent } from "@/lib/events";
import { STATUS_META } from "@/lib/status";
import { employerEngagement, recruiterActivity, statusDistribution } from "@/lib/analytics";

/**
 * Reports deliberately exclude recruiter notes. Notes are private commercial
 * assessments; an administrative export is not a lawful reason to disclose them.
 */
const ADMIN_REPORTS = new Set([
  "candidates",
  "employers",
  "event-participation",
  "employer-engagement",
  "recruiter-engagement",
  "status-distribution",
  "check-ins",
]);

export async function GET(req: Request, ctx: { params: Promise<{ type: string }> }) {
  const { type } = await ctx.params;
  const url = new URL(req.url);
  const eventParam = url.searchParams.get("event") ?? undefined;

  /* ---- Recruiter's own pipeline ------------------------------------------ */
  if (type === "recruiter-pipeline") {
    const auth = await authorize("RECRUITER");
    if (!auth.ok) {
      return NextResponse.json({ message: "Sign in to export." }, { status: auth.status });
    }

    const events = await listRecruiterEvents(auth.session.pid!);
    const active = resolveEvent(events, eventParam);
    const statusRaw = url.searchParams.get("status");
    const status = interactionStatusEnum.enumValues.includes(statusRaw as InteractionStatus)
      ? (statusRaw as InteractionStatus)
      : undefined;

    const { rows } = await queryPipeline({
      recruiterId: auth.session.pid!,
      eventId: active?.id,
      q: url.searchParams.get("q") ?? undefined,
      status,
      favoritesOnly: url.searchParams.get("favorites") === "1",
      program: url.searchParams.get("program") ?? undefined,
      skill: url.searchParams.get("skill") ?? undefined,
      perPage: 100,
      page: 1,
    });

    await recordAudit({
      actor: auth.session,
      action: "report.exported",
      entityType: "report",
      entityId: "recruiter-pipeline",
      summary: `${rows.length} rows exported`,
    });

    return csvResponse(
      stampedName("candidate-pipeline"),
      toCsv(
        ["Candidate code", "First name", "Last name", "Email", "Programme", "Graduation year", "Stage", "Favourite", "Notes", "Last opened"],
        rows.map((r) => [
          r.code,
          r.firstName,
          r.lastName,
          r.email,
          r.program,
          r.graduationYear,
          STATUS_META[r.status].label,
          r.isFavorite ? "Yes" : "No",
          r.noteCount,
          r.lastInteractionAt.toISOString(),
        ]),
      ),
    );
  }

  /* ---- Administrative reports -------------------------------------------- */
  const auth = await authorize("ADMIN", "COORDINATOR");
  if (!auth.ok) {
    return NextResponse.json({ message: "Not authorised for this report." }, { status: auth.status });
  }
  if (!ADMIN_REPORTS.has(type)) {
    return NextResponse.json({ message: "Unknown report." }, { status: 404 });
  }

  await recordAudit({
    actor: auth.session,
    action: "report.exported",
    entityType: "report",
    entityId: type,
  });

  if (type === "candidates") {
    const rows = await db
      .select({
        code: studentProfiles.candidateCode,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
        university: studentProfiles.university,
        program: studentProfiles.program,
        graduationYear: studentProfiles.graduationYear,
        cgpa: studentProfiles.cgpa,
        location: studentProfiles.location,
        hasResume: sql<boolean>`exists (select 1 from resumes r where r.student_id = ${studentProfiles.id} and r.is_current)`,
        registrations: sql<number>`(select count(*)::int from event_registrations er where er.student_id = ${studentProfiles.id} and er.cancelled_at is null)`,
        employersMet: sql<number>`(select count(distinct x.employer_id)::int from candidate_interactions x where x.student_id = ${studentProfiles.id})`,
      })
      .from(studentProfiles)
      .innerJoin(users, eq(studentProfiles.userId, users.id))
      .where(isNull(studentProfiles.deletedAt))
      .orderBy(asc(users.lastName));

    return csvResponse(
      stampedName("candidate-directory"),
      toCsv(
        ["Candidate code", "First name", "Last name", "Email", "University", "Programme", "Graduation year", "CGPA", "Location", "Résumé uploaded", "Fairs registered", "Employers met"],
        rows.map((r) => [
          r.code, r.firstName, r.lastName, r.email, r.university, r.program,
          r.graduationYear, r.cgpa, r.location, r.hasResume ? "Yes" : "No",
          r.registrations, r.employersMet,
        ]),
      ),
    );
  }

  if (type === "employers") {
    const rows = await db
      .select({
        name: employers.name,
        industry: employers.industry,
        headquarters: employers.headquarters,
        companySize: employers.companySize,
        website: employers.website,
        contactEmail: employers.contactEmail,
        recruiters: sql<number>`(select count(*)::int from recruiter_profiles rp where rp.employer_id = ${employers.id})`,
        fairs: sql<number>`(select count(*)::int from employer_events ee where ee.employer_id = ${employers.id})`,
        candidates: sql<number>`(select count(distinct x.student_id)::int from candidate_interactions x where x.employer_id = ${employers.id})`,
      })
      .from(employers)
      .where(isNull(employers.deletedAt))
      .orderBy(asc(employers.name));

    return csvResponse(
      stampedName("employers"),
      toCsv(
        ["Employer", "Industry", "Headquarters", "Size", "Website", "Contact email", "Recruiters", "Fairs attended", "Candidates met"],
        rows.map((r) => [r.name, r.industry, r.headquarters, r.companySize, r.website, r.contactEmail, r.recruiters, r.fairs, r.candidates]),
      ),
    );
  }

  if (type === "event-participation") {
    const rows = await db
      .select({
        name: careerEvents.name,
        status: careerEvents.status,
        venue: careerEvents.venue,
        startsAt: careerEvents.startsAt,
        capacity: careerEvents.capacity,
        registered: sql<number>`(select count(*)::int from event_registrations er where er.event_id = ${careerEvents.id} and er.cancelled_at is null)`,
        checkedIn: sql<number>`(select count(*)::int from check_ins ci where ci.event_id = ${careerEvents.id})`,
        employers: sql<number>`(select count(*)::int from employer_events ee where ee.event_id = ${careerEvents.id})`,
        interactions: sql<number>`(select count(*)::int from candidate_interactions x where x.event_id = ${careerEvents.id})`,
      })
      .from(careerEvents)
      .where(isNull(careerEvents.deletedAt))
      .orderBy(desc(careerEvents.startsAt));

    return csvResponse(
      stampedName("event-participation"),
      toCsv(
        ["Career fair", "Status", "Venue", "Date", "Capacity", "Registered", "Checked in", "Check-in rate %", "Employers", "Interactions"],
        rows.map((r) => [
          r.name, r.status, r.venue, r.startsAt.toISOString().slice(0, 10), r.capacity,
          r.registered, r.checkedIn,
          r.registered ? Math.round((r.checkedIn / r.registered) * 100) : 0,
          r.employers, r.interactions,
        ]),
      ),
    );
  }

  if (!eventParam) {
    return NextResponse.json({ message: "This report needs a career fair." }, { status: 400 });
  }

  if (type === "employer-engagement") {
    const rows = await employerEngagement(eventParam, 500);
    return csvResponse(
      stampedName("employer-engagement"),
      toCsv(
        ["Employer", "Industry", "Candidates seen", "Shortlisted or beyond", "Favourited"],
        rows.map((r) => [r.name, r.industry, r.candidates, r.shortlisted, r.favorites]),
      ),
    );
  }

  if (type === "recruiter-engagement") {
    const rows = await recruiterActivity(eventParam, 500);
    return csvResponse(
      stampedName("recruiter-engagement"),
      toCsv(
        ["Recruiter", "Employer", "Candidates seen", "Shortlisted or beyond"],
        rows.map((r) => [`${r.firstName} ${r.lastName}`, r.employer, r.candidates, r.shortlisted]),
      ),
    );
  }

  if (type === "status-distribution") {
    const rows = await statusDistribution(eventParam);
    const total = rows.reduce((s, r) => s + r.n, 0);
    return csvResponse(
      stampedName("status-distribution"),
      toCsv(
        ["Stage", "Candidates", "Share %"],
        rows.map((r) => [STATUS_META[r.status].label, r.n, total ? Math.round((r.n / total) * 100) : 0]),
      ),
    );
  }

  // check-ins
  const rows = await db
    .select({
      code: studentProfiles.candidateCode,
      firstName: users.firstName,
      lastName: users.lastName,
      program: studentProfiles.program,
      registeredAt: eventRegistrations.registeredAt,
      checkedInAt: sql<Date | null>`(select ci.checked_in_at from check_ins ci where ci.student_id = ${studentProfiles.id} and ci.event_id = ${eventParam})`,
    })
    .from(eventRegistrations)
    .innerJoin(studentProfiles, eq(eventRegistrations.studentId, studentProfiles.id))
    .innerJoin(users, eq(studentProfiles.userId, users.id))
    .where(and(eq(eventRegistrations.eventId, eventParam), isNull(eventRegistrations.cancelledAt)))
    .orderBy(asc(users.lastName));

  return csvResponse(
    stampedName("check-ins"),
    toCsv(
      ["Candidate code", "First name", "Last name", "Programme", "Registered at", "Checked in at", "Attended"],
      rows.map((r) => [
        r.code, r.firstName, r.lastName, r.program,
        r.registeredAt.toISOString(),
        r.checkedInAt ? new Date(r.checkedInAt).toISOString() : "",
        r.checkedInAt ? "Yes" : "No",
      ]),
    ),
  );
}
