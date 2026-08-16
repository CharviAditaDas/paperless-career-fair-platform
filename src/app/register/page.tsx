import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession, HOME_FOR_ROLE } from "@/lib/auth";
import { Wordmark } from "@/components/app-shell";
import { RegisterForm } from "./form";

export const metadata = { title: "Create candidate account" };

export default async function RegisterPage() {
  const session = await getSession();
  if (session) redirect(HOME_FOR_ROLE[session.role]);

  return (
    <div className="min-h-dvh bg-[var(--color-surface)] flex flex-col">
      <header className="h-16 flex items-center px-5 sm:px-8 border-b border-[var(--color-line)]">
        <Wordmark />
        <Link
          href="/login"
          className="ml-auto text-[13px] text-[var(--color-muted)] hover:text-[var(--color-ink)]"
        >
          Already registered? Sign in
        </Link>
      </header>

      <main id="main" className="flex-1 px-5 sm:px-8 py-10 sm:py-14">
        <div className="mx-auto w-full max-w-[560px]">
          <p className="eyebrow mb-3">Candidate registration</p>
          <h1 className="display-lg">Create your candidate account</h1>
          <p className="mt-3 text-[14px] leading-relaxed text-[var(--color-muted)]">
            You&rsquo;ll get a six-character code the moment you finish. That code is how every
            recruiter at every fair will pull up your profile — it never changes.
          </p>

          <div className="mt-8 rounded-[var(--radius-lg)] border border-[var(--color-line)] p-6 sm:p-7 bg-[var(--color-canvas)]">
            <RegisterForm />
          </div>

          <p className="mt-5 text-[12.5px] leading-relaxed text-[var(--color-faint)]">
            Recruiters see your profile only after you register for a fair they are attending.
            Their private notes about you are never shown to you, and never shared between
            competing employers.
          </p>
        </div>
      </main>
    </div>
  );
}
