"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  certifications,
  educations,
  experiences,
  projects,
  skills,
  studentProfiles,
  studentSkills,
  users,
} from "@/db/schema";
import { requireRole } from "@/lib/auth";
import { recordAudit } from "@/lib/audit";
import { slugify } from "@/lib/utils";

export type ActionState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> } | null;

const url = z
  .string()
  .trim()
  .max(300)
  .refine((v) => v === "" || /^https?:\/\/.+/.test(v), "Include the full https:// address.")
  .transform((v) => (v === "" ? null : v));

const profileSchema = z.object({
  firstName: z.string().trim().min(1, "Enter your first name.").max(60),
  lastName: z.string().trim().min(1, "Enter your last name.").max(60),
  headline: z.string().trim().max(140).transform((v) => v || null),
  summary: z.string().trim().max(1500).transform((v) => v || null),
  phone: z.string().trim().max(32).transform((v) => v || null),
  location: z.string().trim().max(120).transform((v) => v || null),
  university: z.string().trim().max(140).transform((v) => v || null),
  degree: z.string().trim().max(140).transform((v) => v || null),
  program: z.string().trim().max(140).transform((v) => v || null),
  specialization: z.string().trim().max(140).transform((v) => v || null),
  graduationYear: z
    .union([z.coerce.number().int().min(2018).max(2040), z.literal("")])
    .transform((v) => (v === "" ? null : (v as number))),
  cgpa: z
    .union([z.coerce.number().min(0).max(10), z.literal("")])
    .transform((v) => (v === "" ? null : (v as number))),
  linkedinUrl: url,
  githubUrl: url,
  portfolioUrl: url,
  openToRelocate: z.union([z.literal("on"), z.literal("")]).optional(),
  skills: z.string().max(1200).optional(),
});

export async function updateProfile(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const session = await requireRole("STUDENT");
  const parsed = profileSchema.safeParse(Object.fromEntries(formData.entries()));

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const k = String(issue.path[0]);
      if (!fieldErrors[k]) fieldErrors[k] = issue.message;
    }
    return { fieldErrors, error: "Some fields need attention." };
  }

  const d = parsed.data;

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ firstName: d.firstName, lastName: d.lastName })
      .where(eq(users.id, session.sub));

    await tx
      .update(studentProfiles)
      .set({
        headline: d.headline,
        summary: d.summary,
        phone: d.phone,
        location: d.location,
        university: d.university,
        degree: d.degree,
        program: d.program,
        specialization: d.specialization,
        graduationYear: d.graduationYear,
        cgpa: d.cgpa,
        linkedinUrl: d.linkedinUrl,
        githubUrl: d.githubUrl,
        portfolioUrl: d.portfolioUrl,
        openToRelocate: d.openToRelocate === "on",
      })
      .where(eq(studentProfiles.id, session.pid!));

    // Skills arrive as a comma-separated list; resolve each to the shared
    // catalogue so analytics can aggregate across candidates.
    const names = [
      ...new Set(
        (d.skills ?? "")
          .split(",")
          .map((s) => s.trim())
          .filter((s) => s.length > 0 && s.length <= 48)
          .slice(0, 40),
      ),
    ];

    await tx.delete(studentSkills).where(eq(studentSkills.studentId, session.pid!));

    for (const name of names) {
      const [existing] = await tx.select().from(skills).where(eq(skills.name, name)).limit(1);
      const skill =
        existing ??
        (
          await tx
            .insert(skills)
            .values({ name, category: "TECHNICAL" })
            .onConflictDoNothing()
            .returning()
        )[0] ??
        (await tx.select().from(skills).where(eq(skills.name, name)).limit(1))[0];

      if (skill) {
        await tx
          .insert(studentSkills)
          .values({ studentId: session.pid!, skillId: skill.id })
          .onConflictDoNothing();
      }
    }
  });

  await recordAudit({
    actor: session,
    action: "profile.updated",
    entityType: "student_profile",
    entityId: session.pid,
    summary: "Candidate updated their profile",
  });

  revalidatePath("/student/profile");
  revalidatePath("/student");
  return { ok: true };
}

/* ---- Repeatable sections -------------------------------------------------- */

export async function addEducation(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireRole("STUDENT");
  const schema = z.object({
    institution: z.string().trim().min(1, "Enter the institution.").max(140),
    degree: z.string().trim().min(1, "Enter the qualification.").max(140),
    fieldOfStudy: z.string().trim().max(140).transform((v) => v || null),
    startYear: z.coerce.number().int().min(1980).max(2040),
    endYear: z
      .union([z.coerce.number().int().min(1980).max(2040), z.literal("")])
      .transform((v) => (v === "" ? null : (v as number))),
    grade: z.string().trim().max(60).transform((v) => v || null),
  });
  const parsed = schema.safeParse(Object.fromEntries(fd.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check that entry." };

  await db.insert(educations).values({ studentId: session.pid!, ...parsed.data });
  revalidatePath("/student/profile");
  return { ok: true };
}

export async function addExperience(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireRole("STUDENT");
  const schema = z.object({
    organisation: z.string().trim().min(1, "Enter the organisation.").max(140),
    title: z.string().trim().min(1, "Enter your role.").max(140),
    location: z.string().trim().max(120).transform((v) => v || null),
    startDate: z.string().min(1, "Enter a start date."),
    endDate: z.string().optional(),
    isCurrent: z.union([z.literal("on"), z.literal("")]).optional(),
    description: z.string().trim().max(800).transform((v) => v || null),
  });
  const parsed = schema.safeParse(Object.fromEntries(fd.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check that entry." };

  const d = parsed.data;
  await db.insert(experiences).values({
    studentId: session.pid!,
    organisation: d.organisation,
    title: d.title,
    location: d.location,
    startDate: new Date(d.startDate),
    endDate: d.isCurrent === "on" || !d.endDate ? null : new Date(d.endDate),
    isCurrent: d.isCurrent === "on",
    description: d.description,
  });
  revalidatePath("/student/profile");
  return { ok: true };
}

export async function addProject(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireRole("STUDENT");
  const schema = z.object({
    title: z.string().trim().min(1, "Give the project a title.").max(140),
    description: z.string().trim().min(1, "Describe what it does.").max(800),
    technologies: z.string().trim().max(300).optional(),
    link: z
      .string()
      .trim()
      .max(300)
      .refine((v) => v === "" || /^https?:\/\/.+/.test(v), "Include the full https:// address.")
      .transform((v) => (v === "" ? null : v)),
  });
  const parsed = schema.safeParse(Object.fromEntries(fd.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check that entry." };

  await db.insert(projects).values({
    studentId: session.pid!,
    title: parsed.data.title,
    description: parsed.data.description,
    link: parsed.data.link,
    technologies: (parsed.data.technologies ?? "")
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 12),
  });
  revalidatePath("/student/profile");
  return { ok: true };
}

export async function addCertification(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const session = await requireRole("STUDENT");
  const schema = z.object({
    name: z.string().trim().min(1, "Enter the certification.").max(160),
    issuer: z.string().trim().min(1, "Enter who issued it.").max(140),
    issuedOn: z.string().optional(),
    credentialUrl: z
      .string()
      .trim()
      .max(300)
      .refine((v) => v === "" || /^https?:\/\/.+/.test(v), "Include the full https:// address.")
      .transform((v) => (v === "" ? null : v)),
  });
  const parsed = schema.safeParse(Object.fromEntries(fd.entries()));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check that entry." };

  await db.insert(certifications).values({
    studentId: session.pid!,
    name: parsed.data.name,
    issuer: parsed.data.issuer,
    issuedOn: parsed.data.issuedOn ? new Date(parsed.data.issuedOn) : null,
    credentialUrl: parsed.data.credentialUrl,
  });
  revalidatePath("/student/profile");
  return { ok: true };
}

/** Every delete is scoped by studentId so one candidate can't remove another's rows. */
export async function removeEntry(kind: string, id: string) {
  const session = await requireRole("STUDENT");
  const table =
    kind === "education"
      ? educations
      : kind === "experience"
        ? experiences
        : kind === "project"
          ? projects
          : kind === "certification"
            ? certifications
            : null;
  if (!table) return;

  await db.delete(table).where(and(eq(table.id, id), eq(table.studentId, session.pid!)));
  revalidatePath("/student/profile");
}
