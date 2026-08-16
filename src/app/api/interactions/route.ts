import { NextResponse } from "next/server";
import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { candidateInteractions, interactionStatusEnum } from "@/db/schema";
import { authorize } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";

const patchSchema = z.object({
  interactionId: z.string().min(1).max(64),
  status: z.enum(interactionStatusEnum.enumValues).optional(),
  isFavorite: z.boolean().optional(),
});

export async function PATCH(req: Request) {
  const auth = await authorize("RECRUITER");
  if (!auth.ok) {
    return NextResponse.json(
      { ok: false, message: "Sign in again to update this candidate." },
      { status: auth.status },
    );
  }

  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success || (!parsed.data.status && parsed.data.isFavorite === undefined)) {
    return NextResponse.json(
      { ok: false, message: "Nothing to update on that candidate." },
      { status: 400 },
    );
  }

  // Ownership check: a recruiter may only mutate their own interaction rows.
  const [existing] = await db
    .select()
    .from(candidateInteractions)
    .where(
      and(
        eq(candidateInteractions.id, parsed.data.interactionId),
        eq(candidateInteractions.recruiterId, auth.session.pid!),
      ),
    )
    .limit(1);

  if (!existing) {
    return NextResponse.json(
      { ok: false, message: "That candidate isn't in your pipeline." },
      { status: 404 },
    );
  }

  const [updated] = await db
    .update(candidateInteractions)
    .set({
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(parsed.data.isFavorite !== undefined ? { isFavorite: parsed.data.isFavorite } : {}),
      lastInteractionAt: new Date(),
    })
    .where(eq(candidateInteractions.id, existing.id))
    .returning();

  await recordAudit({
    actor: auth.session,
    action: parsed.data.status ? "interaction.status_changed" : "interaction.favorited",
    entityType: "candidate_interaction",
    entityId: existing.id,
    summary: parsed.data.status
      ? `Status set to ${parsed.data.status}`
      : `Favourite set to ${parsed.data.isFavorite}`,
  });

  return NextResponse.json({
    ok: true,
    status: updated!.status,
    isFavorite: updated!.isFavorite,
  });
}
