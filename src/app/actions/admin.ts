"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  careerEvents,
  checkIns,
  employerEvents,
  employers,
  eventRegistrations,
  recruiterEvents,
  recruiterProfiles,
  studentProfiles,
} from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { slugify } from "@/lib/utils";
import { normaliseCode, isValidCodeFormat } from "@/lib/code-format";

export type AdminState = { ok?: boolean; error?: string; message?: string } | null;

const eventSchema = z
  .object({
    name: z.string().trim().min(3, "Give the fair a name.").max(140),
    description: z.string().trim().max(1000).transform((v) => v || null),
    venue: z.string().trim().min(1, "Enter the venue.").max(160),
    startsAt: z.string().min(1, "Set a start time."),
    endsAt: z.string().min(1, "Set an end time."),
    registrationOpensAt: z.string().min(1, "Set when registration opens."),
    registrationClosesAt: z.string().min(1, "Set when registration closes."),
    capacity: z
      .union([z.coerce.number().int().min(1).max(100000), z.literal("")])
      .transform((v) => (v === "" ? null : (v as number))),
    status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
  })
  .refine((d) => new Date(d.endsAt) > new Date(d.startsAt), {
    message: "The fair must end after it starts.",
    path: ["endsAt"],
  })
  .refine((d) => new Date(d.registrationClosesAt) > new Date(d.registrationOpensAt), {
    message: "Registration must close after it opens.",
    path: ["registrationClosesAt"],
  });

export async function createEvent(_prev: AdminState, fd: FormData): Promise<AdminState> {
  const session = await requireRole("ADMIN", "COORDINATOR");
  const parsed = eventSchema.safeParse(Object.fromEntries(fd.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the details." };

  const d = parsed.data;
  let slug = slugify(d.name);
  const [clash] = await db.select().from(careerEvents).where(eq(careerEvents.slug, slug)).limit(1);
  if (clash) slug = `${slug}-${Date.now().toString(36).slice(-4)}`;

  const [created] = await db
    .insert(careerEvents)
    .values({
      name: d.name,
      slug,
      description: d.description,
      venue: d.venue,
      startsAt: new Date(d.startsAt),
      endsAt: new Date(d.endsAt),
      registrationOpensAt: new Date(d.registrationOpensAt),
      registrationClosesAt: new Date(d.registrationClosesAt),
      capacity: d.capacity,
      status: d.status,
      createdById: session.sub,
    })
    .returning();

  await recordAudit({
    actor: session,
    action: "event.created",
    entityType: "career_event",
    entityId: created!.id,
    summary: `${d.name} created as ${d.status}`,
  });

  revalidatePath("/admin/events");
  redirect(`/admin/events?created=${created!.id}`);
}

export async function updateEventStatus(
  eventId: string,
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED",
): Promise<AdminState> {
  const session = await requireRole("ADMIN", "COORDINATOR");

  const [updated] = await db
    .update(careerEvents)
    .set({ status })
    .where(eq(careerEvents.id, eventId))
    .returning();
  if (!updated) return { error: "That fair no longer exists." };

  await recordAudit({
    actor: session,
    action: status === "PUBLISHED" ? "event.published" : status === "ARCHIVED" ? "event.archived" : "event.updated",
    entityType: "career_event",
    entityId: eventId,
    summary: `Status set to ${status}`,
  });

  revalidatePath("/admin/events");
  revalidatePath("/admin");
  return {
    ok: true,
    message:
      status === "PUBLISHED"
        ? `${updated.name} is live — candidates can register.`
        : status === "ARCHIVED"
          ? `${updated.name} archived.`
          : `${updated.name} moved back to draft.`,
  };
}

/** Adds or removes an employer booth, and cleans up recruiter assignments. */
export async function toggleEmployerAtEvent(
  eventId: string,
  employerId: string,
  attending: boolean,
): Promise<AdminState> {
  const session = await requireRole("ADMIN", "COORDINATOR");

  if (attending) {
    await db.insert(employerEvents).values({ employerId, eventId }).onConflictDoNothing();
    const recruiters = await db
      .select({ id: recruiterProfiles.id })
      .from(recruiterProfiles)
      .where(eq(recruiterProfiles.employerId, employerId));
    for (const r of recruiters) {
      await db
        .insert(recruiterEvents)
        .values({ recruiterId: r.id, eventId })
        .onConflictDoNothing();
    }
  } else {
    await db
      .delete(employerEvents)
      .where(and(eq(employerEvents.employerId, employerId), eq(employerEvents.eventId, eventId)));
    await db.execute(sql`
      delete from recruiter_events re
      using recruiter_profiles rp
      where re.recruiter_id = rp.id
        and rp.employer_id = ${employerId}
        and re.event_id = ${eventId}
    `);
  }

  await recordAudit({
    actor: session,
    action: "event.updated",
    entityType: "career_event",
    entityId: eventId,
    summary: `${attending ? "Added" : "Removed"} employer booth`,
  });

  revalidatePath(`/admin/events/${eventId}`);
  return { ok: true, message: attending ? "Employer added to this fair." : "Employer removed." };
}

/** Volunteer/coordinator check-in desk: look a candidate up by code. */
export async function deskCheckIn(eventId: string, rawCode: string): Promise<AdminState> {
  const session = await requireRole("VOLUNTEER", "COORDINATOR", "ADMIN");
  const code = normaliseCode(rawCode);

  if (!isValidCodeFormat(code)) {
    return { error: "That isn't a valid six-character code. Check for O/0 and I/1." };
  }

  const [row] = await db
    .select({
      studentId: studentProfiles.id,
      registered: sql<boolean>`exists (
        select 1 from event_registrations er
        where er.student_id = ${studentProfiles.id}
          and er.event_id = ${eventId}
          and er.cancelled_at is null
      )`,
      already: sql<boolean>`exists (
        select 1 from check_ins ci
        where ci.student_id = ${studentProfiles.id} and ci.event_id = ${eventId}
      )`,
      name: sql<string>`(select u.first_name || ' ' || u.last_name from users u where u.id = ${studentProfiles.userId})`,
    })
    .from(studentProfiles)
    .where(eq(studentProfiles.candidateCode, code))
    .limit(1);

  if (!row) return { error: `No candidate is using code ${code}.` };
  if (!row.registered) {
    return { error: `${row.name} isn't registered for this fair. Ask them to register first.` };
  }
  if (row.already) return { ok: true, message: `${row.name} was already checked in.` };

  await db
    .insert(checkIns)
    .values({ studentId: row.studentId, eventId, operatorId: session.sub })
    .onConflictDoNothing();

  await recordAudit({
    actor: session,
    action: "checkin.recorded",
    entityType: "career_event",
    entityId: eventId,
    summary: `Desk check-in for ${code}`,
  });

  revalidatePath("/desk");
  revalidatePath("/admin");
  return { ok: true, message: `${row.name} checked in.` };
}
