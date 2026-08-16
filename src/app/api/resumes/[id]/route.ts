import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { candidateInteractions, resumes } from "@/db/schema";
import { getSession } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";

/**
 * Résumés are never served from a public path. Every read is authorized:
 * the owning candidate, an administrator, or a recruiter who has an existing
 * interaction with that candidate (which means they were given the code).
 */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ message: "Sign in to view this résumé." }, { status: 401 });
  }

  const { id } = await ctx.params;
  const [resume] = await db.select().from(resumes).where(eq(resumes.id, id)).limit(1);
  if (!resume) {
    return NextResponse.json({ message: "That résumé is no longer available." }, { status: 404 });
  }

  let permitted = false;

  if (session.role === "STUDENT") {
    permitted = session.pid === resume.studentId;
  } else if (session.role === "ADMIN" || session.role === "COORDINATOR") {
    permitted = true;
  } else if (session.role === "RECRUITER" && session.pid) {
    const [link] = await db
      .select({ id: candidateInteractions.id })
      .from(candidateInteractions)
      .where(
        and(
          eq(candidateInteractions.studentId, resume.studentId),
          eq(candidateInteractions.recruiterId, session.pid),
        ),
      )
      .limit(1);
    permitted = Boolean(link);
  }

  if (!permitted) {
    return NextResponse.json(
      { message: "You don't have access to this résumé." },
      { status: 403 },
    );
  }

  if (session.role === "RECRUITER") {
    await recordAudit({
      actor: session,
      action: "candidate.accessed",
      entityType: "resume",
      entityId: resume.id,
      summary: "Résumé opened",
    });
  }

  const body = new Uint8Array(resume.data);
  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": resume.mimeType,
      "Content-Length": String(resume.sizeBytes),
      "Content-Disposition": `inline; filename="${resume.filename.replace(/"/g, "")}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
