import "server-only";
import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { recruiterProfiles, studentProfiles, users, type Role } from "@/db/schema";
import { eq, and, isNull } from "drizzle-orm";
import { readSession, type SessionPayload } from "@/lib/session";

const BCRYPT_ROUNDS = 12;

export function hashPassword(plain: string) {
  return bcrypt.hash(plain, BCRYPT_ROUNDS);
}

export function verifyPassword(plain: string, hash: string) {
  return bcrypt.compare(plain, hash);
}

/** Landing route for each role after sign-in. */
export const HOME_FOR_ROLE: Record<Role, string> = {
  STUDENT: "/student",
  RECRUITER: "/recruiter",
  ADMIN: "/admin",
  COORDINATOR: "/admin",
  VOLUNTEER: "/desk",
};

export async function getSession(): Promise<SessionPayload | null> {
  return readSession();
}

/** Requires any authenticated user. Redirects to sign-in otherwise. */
export async function requireUser(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) redirect("/login");
  return session;
}

/**
 * Server-side authorization gate. Every protected page and route handler calls
 * this — the middleware is a fast pre-filter, not the enforcement point.
 */
export async function requireRole(...allowed: Role[]): Promise<SessionPayload> {
  const session = await requireUser();
  if (!allowed.includes(session.role)) redirect("/denied");
  return session;
}

/** Non-redirecting variant for API route handlers. */
export async function authorize(...allowed: Role[]) {
  const session = await getSession();
  if (!session) return { ok: false as const, status: 401, session: null };
  if (allowed.length && !allowed.includes(session.role)) {
    return { ok: false as const, status: 403, session: null };
  }
  return { ok: true as const, status: 200, session };
}

/** Builds a session payload with the profile/employer ids the app needs. */
export async function buildSessionPayload(userId: string): Promise<SessionPayload | null> {
  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.id, userId), isNull(users.deletedAt)))
    .limit(1);
  if (!user || !user.isActive) return null;

  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    name: `${user.firstName} ${user.lastName}`,
  };

  if (user.role === "STUDENT") {
    const [sp] = await db
      .select({ id: studentProfiles.id })
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, user.id))
      .limit(1);
    payload.pid = sp?.id;
  } else if (user.role === "RECRUITER") {
    const [rp] = await db
      .select({ id: recruiterProfiles.id, employerId: recruiterProfiles.employerId })
      .from(recruiterProfiles)
      .where(eq(recruiterProfiles.userId, user.id))
      .limit(1);
    payload.pid = rp?.id;
    payload.eid = rp?.employerId;
  }

  return payload;
}
