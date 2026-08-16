import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { candidateInteractions, recruiterNotes } from "@/db/schema";
import { authorize } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";

const createSchema = z.object({
  interactionId: z.string().min(1).max(64),
  body: z.string().trim().min(1, "Write something first.").max(2000),
});

export async function POST(req: Request) {
  const auth = await authorize("RECRUITER");
  if (!auth.ok) {
    return NextResponse.json({ ok: false, message: "Sign in again to add notes." }, { status: auth.status });
  }

  const parsed = createSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, message: parsed.error.issues[0]?.message ?? "That note couldn't be saved." },
      { status: 400 },
    );
  }

  const [interaction] = await db
    .select()
    .from(candidateInteractions)
    .where(
      and(
        eq(candidateInteractions.id, parsed.data.interactionId),
        eq(candidateInteractions.recruiterId, auth.session.pid!),
      ),
    )
    .limit(1);

  if (!interaction) {
    return NextResponse.json(
      { ok: false, message: "That candidate isn't in your pipeline." },
      { status: 404 },
    );
  }

  const [note] = await db
    .insert(recruiterNotes)
    .values({
      interactionId: interaction.id,
      studentId: interaction.studentId,
      recruiterId: interaction.recruiterId,
      employerId: interaction.employerId,
      eventId: interaction.eventId,
      body: parsed.data.body,
    })
    .returning();

  await db
    .update(candidateInteractions)
    .set({ lastInteractionAt: new Date() })
    .where(eq(candidateInteractions.id, interaction.id));

  await recordAudit({
    actor: auth.session,
    action: "note.created",
    entityType: "recruiter_note",
    entityId: note!.id,
    summary: "Private note added to a candidate",
  });

  return NextResponse.json({
    ok: true,
    note: { id: note!.id, body: note!.body, createdAt: note!.createdAt },
  });
}

const deleteSchema = z.object({ noteId: z.string().min(1).max(64) });

export async function DELETE(req: Request) {
  const auth = await authorize("RECRUITER");
  if (!auth.ok) {
    return NextResponse.json({ ok: false, message: "Sign in again." }, { status: auth.status });
  }

  const parsed = deleteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, message: "Note not specified." }, { status: 400 });
  }

  // Notes are private to their author — not merely to the employer.
  const [note] = await db
    .select()
    .from(recruiterNotes)
    .where(
      and(
        eq(recruiterNotes.id, parsed.data.noteId),
        eq(recruiterNotes.recruiterId, auth.session.pid!),
        isNull(recruiterNotes.deletedAt),
      ),
    )
    .limit(1);

  if (!note) {
    return NextResponse.json({ ok: false, message: "That note isn't yours to remove." }, { status: 404 });
  }

  await db
    .update(recruiterNotes)
    .set({ deletedAt: new Date() })
    .where(eq(recruiterNotes.id, note.id));

  await recordAudit({
    actor: auth.session,
    action: "note.deleted",
    entityType: "recruiter_note",
    entityId: note.id,
  });

  return NextResponse.json({ ok: true });
}
