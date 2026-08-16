import { redirect } from "next/navigation";
import Link from "next/link";
import { getSession, HOME_FOR_ROLE } from "@/lib/auth";
import { Wordmark } from "@/components/app-shell";
import { SignInForm } from "./form";

export const metadata = { title: "Sign in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const session = await getSession();
  if (session) redirect(HOME_FOR_ROLE[session.role]);
  const { next } = await searchParams;

  return (
    <div className="min-h-dvh grid lg:grid-cols-[1fr_minmax(420px,44%)]">
      {/* Editorial panel */}
      <div className="hidden lg:flex flex-col justify-between bg-[var(--color-brand)] text-white p-10 relative overflow-hidden">
        <div className="relative z-10">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid place-items-center h-7 w-7 rounded-[6px] bg-white/15 font-mono text-[13px] font-semibold">
              K
            </span>
            <span className="text-[15px] font-semibold tracking-[-0.02em]">Kiosk</span>
          </Link>
        </div>
        <div className="relative z-10 max-w-md">
          <p className="text-[11px] font-mono uppercase tracking-[0.13em] text-white/55">
            Career fair operations
          </p>
          <p className="mt-5 text-[30px] leading-[1.15] font-semibold tracking-[-0.03em]">
            Every conversation at the booth becomes a record Career Services can act on.
          </p>
          <p className="mt-5 text-[14px] leading-relaxed text-white/70">
            Candidates carry a six-character code instead of a paper stack. Recruiters type it in.
            Everything after that is captured automatically.
          </p>
        </div>
        <p className="relative z-10 text-[12px] text-white/45">
          Access is scoped to your role. Sessions expire after eight hours.
        </p>
        <div
          className="absolute -right-24 -bottom-24 h-[420px] w-[420px] rounded-full bg-white/[0.045]"
          aria-hidden="true"
        />
        <div
          className="absolute -right-8 top-1/3 h-[220px] w-[220px] rounded-full bg-white/[0.035]"
          aria-hidden="true"
        />
      </div>

      {/* Form panel */}
      <div className="flex flex-col bg-[var(--color-surface)]">
        <div className="lg:hidden h-16 flex items-center px-5 border-b border-[var(--color-line)]">
          <Wordmark />
        </div>
        <main id="main" className="flex-1 grid place-items-center px-5 sm:px-10 py-10">
          <div className="w-full max-w-[380px]">
            <h1 className="text-[26px] font-semibold tracking-[-0.03em]">Sign in</h1>
            <p className="mt-2 text-[13.5px] text-[var(--color-muted)]">
              Candidates, recruiters and Career Services all sign in here. You&rsquo;ll land on the
              right workspace for your role.
            </p>
            <div className="mt-7">
              <SignInForm next={next} />
            </div>
            <p className="mt-7 text-[13px] text-[var(--color-muted)]">
              New candidate?{" "}
              <Link
                href="/register"
                className="text-[var(--color-brand)] font-medium underline underline-offset-4 decoration-[var(--color-brand-line)]"
              >
                Create an account
              </Link>
            </p>
            <p className="mt-3 text-[12.5px] text-[var(--color-faint)] leading-relaxed">
              Recruiter and Career Services accounts are provisioned by the Career Services
              Division.
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}
