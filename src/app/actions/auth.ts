"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import { studentProfiles, users } from "@/db/schema";
import { buildSessionPayload, hashPassword, verifyPassword, HOME_FOR_ROLE } from "@/lib/auth";
import { createSessionCookie, destroySessionCookie } from "@/lib/session";
import { allocateCandidateCode } from "@/lib/candidate-code";
import { recordAudit } from "@/lib/audit";

export type FormState = { error?: string; fieldErrors?: Record<string, string> } | null;

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export async function signIn(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] = issue.message;
    return { fieldErrors };
  }

  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.email, parsed.data.email), isNull(users.deletedAt)))
    .limit(1);

  // Uniform failure message: never reveal whether an address is registered.
  const generic = { error: "That email and password combination doesn't match an account." };
  if (!user || !user.isActive) return generic;

  const ok = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!ok) return generic;

  const payload = await buildSessionPayload(user.id);
  if (!payload) return generic;

  await db.update(users).set({ lastLoginAt: new Date() }).where(eq(users.id, user.id));
  await createSessionCookie(payload);
  await recordAudit({
    actor: payload,
    action: "user.signed_in",
    entityType: "user",
    entityId: user.id,
    summary: `${payload.role} signed in`,
  });

  const nextRaw = formData.get("next");
  const next = typeof nextRaw === "string" && nextRaw.startsWith("/") ? nextRaw : null;
  redirect(next ?? HOME_FOR_ROLE[user.role]);
}

const registerSchema = z
  .object({
    firstName: z.string().trim().min(1, "Enter your first name.").max(60),
    lastName: z.string().trim().min(1, "Enter your last name.").max(60),
    email: z.string().trim().toLowerCase().email("Enter a valid email address."),
    password: z
      .string()
      .min(10, "Use at least 10 characters.")
      .regex(/[a-z]/, "Include a lowercase letter.")
      .regex(/[A-Z]/, "Include an uppercase letter.")
      .regex(/[0-9]/, "Include a number."),
    confirm: z.string(),
    university: z.string().trim().max(120).optional(),
    program: z.string().trim().max(120).optional(),
    graduationYear: z.coerce.number().int().min(2020).max(2035).optional(),
  })
  .refine((d) => d.password === d.confirm, {
    message: "Passwords don't match.",
    path: ["confirm"],
  });

export async function registerStudent(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = Object.fromEntries(formData.entries());
  const parsed = registerSchema.safeParse({
    ...raw,
    graduationYear: raw.graduationYear ? Number(raw.graduationYear) : undefined,
  });
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0]);
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return { fieldErrors };
  }

  const d = parsed.data;
  const [existing] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, d.email))
    .limit(1);
  if (existing) {
    return { fieldErrors: { email: "An account already uses this email address." } };
  }

  const passwordHash = await hashPassword(d.password);
  const code = await allocateCandidateCode();

  const created = await db.transaction(async (tx) => {
    const [user] = await tx
      .insert(users)
      .values({
        email: d.email,
        passwordHash,
        role: "STUDENT",
        firstName: d.firstName,
        lastName: d.lastName,
      })
      .returning();

    await tx.insert(studentProfiles).values({
      userId: user!.id,
      candidateCode: code,
      university: d.university || null,
      program: d.program || null,
      graduationYear: d.graduationYear ?? null,
    });

    return user!;
  });

  const payload = await buildSessionPayload(created.id);
  if (!payload) return { error: "Account created, but sign-in failed. Try signing in." };

  await createSessionCookie(payload);
  await recordAudit({
    actor: payload,
    action: "user.registered",
    entityType: "user",
    entityId: created.id,
    summary: "Candidate account created",
  });

  redirect("/student?welcome=1");
}

export async function signOutAction() {
  await destroySessionCookie();
  redirect("/login");
}
