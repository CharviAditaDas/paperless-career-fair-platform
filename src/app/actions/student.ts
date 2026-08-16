"use server";

import { revalidatePath } from "next/cache";
import { and, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { careerEvents, checkIns, eventRegistrations, resumes } from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { registrationOpen, eventPhase } from "@/lib/events";

export type ActionState = { ok?: boolean; error?: string; message?: string } | null;

const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const PDF_MAGIC = "%PDF-";

export async function uploadResume(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireRole("STUDENT");
  const file = fd.get("resume");

  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a PDF to upload." };
  }
  if (file.size > MAX_RESUME_BYTES) {
    return { error: "That file is over 5 MB. Export a smaller PDF and try again." };
  }
  if (file.type !== "application/pdf") {
    return { error: "Résumés must be PDF files." };
  }

  const buffer = Buffer.from(await file.arrayBuffer());

  // Content sniffing: a renamed .exe won't pass just because the extension does.
  if (buffer.subarray(0, 5).toString("latin1") !== PDF_MAGIC) {
    return { error: "That file isn't a valid PDF. Re-export it and try again." };
  }

  const safeName = file.name.replace(/[^\w.\- ]/g, "").slice(0, 120) || "resume.pdf";

  await db.transaction(async (tx) => {
    await tx
      .update(resumes)
      .set({ isCurrent: false })
      .where(eq(resumes.studentId, session.pid!));

    await tx.insert(resumes).values({
      studentId: session.pid!,
      filename: safeName,
      mimeType: "application/pdf",
      sizeBytes: buffer.byteLength,
      data: buffer,
      isCurrent: true,
    });
  });

  await recordAudit({
    actor: session,
    action: "resume.uploaded",
    entityType: "resume",
    entityId: session.pid,
    summary: `${safeName} (${Math.round(buffer.byteLength / 1024)} KB)`,
  });

  revalidatePath("/student/resume");
  revalidatePath("/student");
  return { ok: true, message: "Résumé uploaded. Recruiters will see this version." };
}

export async function registerForEvent(eventId: string): Promise<ActionState> {
  const session = await requireRole("STUDENT");

  const [event] = await db
    .select()
    .from(careerEvents)
    .where(and(eq(careerEvents.id, eventId), isNull(careerEvents.deletedAt)))
    .limit(1);

  if (!event || event.status !== "PUBLISHED") {
    return { error: "That fair isn't open for registration." };
  }
  if (!registrationOpen(event)) {
    return { error: "Registration for this fair has closed." };
  }

  if (event.capacity) {
    const [row] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(eventRegistrations)
      .where(and(eq(eventRegistrations.eventId, eventId), isNull(eventRegistrations.cancelledAt)));
    if ((row?.n ?? 0) >= event.capacity) {
      return { error: "This fair has reached capacity. Contact Career Services for a waitlist." };
    }
  }

  // The unique index on (student, event) is the real guard against duplicates;
  // the upsert simply reactivates a previously cancelled registration.
  await db
    .insert(eventRegistrations)
    .values({ studentId: session.pid!, eventId })
    .onConflictDoUpdate({
      target: [eventRegistrations.studentId, eventRegistrations.eventId],
      set: { cancelledAt: null, registeredAt: new Date() },
    });

  await recordAudit({
    actor: session,
    action: "registration.created",
    entityType: "career_event",
    entityId: eventId,
    summary: `Registered for ${event.name}`,
  });

  revalidatePath("/student/events");
  revalidatePath("/student");
  return { ok: true, message: `You're registered for ${event.name}.` };
}

export async function cancelRegistration(eventId: string): Promise<ActionState> {
  const session = await requireRole("STUDENT");

  await db
    .update(eventRegistrations)
    .set({ cancelledAt: new Date() })
    .where(
      and(
        eq(eventRegistrations.studentId, session.pid!),
        eq(eventRegistrations.eventId, eventId),
      ),
    );

  revalidatePath("/student/events");
  revalidatePath("/student");
  return { ok: true, message: "Registration cancelled." };
}

export async function checkInToEvent(eventId: string): Promise<ActionState> {
  const session = await requireRole("STUDENT");

  const [event] = await db
    .select()
    .from(careerEvents)
    .where(eq(careerEvents.id, eventId))
    .limit(1);
  if (!event) return { error: "That fair no longer exists." };

  const [registration] = await db
    .select()
    .from(eventRegistrations)
    .where(
      and(
        eq(eventRegistrations.studentId, session.pid!),
        eq(eventRegistrations.eventId, eventId),
        isNull(eventRegistrations.cancelledAt),
      ),
    )
    .limit(1);
  if (!registration) return { error: "Register for this fair before checking in." };

  if (eventPhase(event) === "upcoming") {
    return { error: "Check-in opens when the fair starts." };
  }

  await db
    .insert(checkIns)
    .values({ studentId: session.pid!, eventId, operatorId: session.sub })
    .onConflictDoNothing();

  await recordAudit({
    actor: session,
    action: "checkin.recorded",
    entityType: "career_event",
    entityId: eventId,
    summary: `Self check-in at ${event.name}`,
  });

  revalidatePath("/student/events");
  revalidatePath("/student");
  return { ok: true, message: `Checked in to ${event.name}.` };
}
