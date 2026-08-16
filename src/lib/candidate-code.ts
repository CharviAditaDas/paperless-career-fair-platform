import "server-only";
import { randomInt } from "node:crypto";
import { db } from "@/db";
import { studentProfiles } from "@/db/schema";
import { eq } from "drizzle-orm";
import { CODE_ALPHABET, CODE_LENGTH } from "@/lib/code-format";

export * from "@/lib/code-format";

/** Cryptographically random. Not derived from email, student ID or row id. */
export function generateCandidateCode(): string {
  let out = "";
  for (let i = 0; i < CODE_LENGTH; i++) {
    out += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)];
  }
  return out;
}

/** Allocates a code that is unique at the database level. */
export async function allocateCandidateCode(maxAttempts = 12): Promise<string> {
  for (let i = 0; i < maxAttempts; i++) {
    const code = generateCandidateCode();
    const [existing] = await db
      .select({ id: studentProfiles.id })
      .from(studentProfiles)
      .where(eq(studentProfiles.candidateCode, code))
      .limit(1);
    if (!existing) return code;
  }
  throw new Error("Could not allocate a unique candidate code.");
}
