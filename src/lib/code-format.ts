/**
 * Pure candidate-code rules. Kept free of database imports so the same
 * validation runs in the browser and on the server without bundling `pg`.
 *
 * The alphabet excludes the pairs people confuse on screen (O/0, I/1/L) and
 * the one letter that is unreliable read aloud across a noisy booth (U, heard
 * as "you"). 30 symbols ^ 6 = 729 million codes.
 */
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTVWXYZ23456789";
export const CODE_LENGTH = 6;

const CODE_PATTERN = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`);

/** Uppercases and strips separators people add when writing a code down. */
export function normaliseCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[\s\-_.]/g, "")
    .slice(0, CODE_LENGTH);
}

export function isValidCodeFormat(code: string): boolean {
  return CODE_PATTERN.test(code);
}

/**
 * Explains *why* a code is malformed so the recruiter can fix it at the booth
 * instead of retyping blindly.
 */
export function describeCodeProblem(code: string): string | null {
  if (code.length === 0) return "Enter a candidate code to continue.";
  if (code.length < CODE_LENGTH) return `Candidate codes are ${CODE_LENGTH} characters.`;
  const bad = [...new Set(code.split("").filter((c) => !CODE_ALPHABET.includes(c)))];
  if (bad.length > 0) {
    return `Codes never contain ${bad.join(", ")}. Check for O/0, I/1 and L.`;
  }
  return null;
}
