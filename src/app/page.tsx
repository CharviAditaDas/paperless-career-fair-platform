import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import { getSession, HOME_FOR_ROLE } from "@/lib/auth";
import { LinkButton } from "@/components/ui";
import { Wordmark } from "@/components/app-shell";
import { CodeDisplay } from "@/components/code-field";

export default async function LandingPage() {
  const session = await getSession();
  if (session) redirect(HOME_FOR_ROLE[session.role]);

  return (
    <div className="min-h-dvh flex flex-col">
      <header className="h-16 flex items-center px-5 sm:px-8 border-b border-[var(--color-line)] bg-[var(--color-surface)]">
        <Wordmark />
        <nav className="ml-auto flex items-center gap-2">
          <LinkButton href="/login" variant="ghost" size="sm">
            Sign in
          </LinkButton>
          <LinkButton href="/register" variant="primary" size="sm">
            Create candidate account
          </LinkButton>
        </nav>
      </header>

      <main id="main" className="flex-1">
        {/* Hero: the exchange itself, not a screenshot of a dashboard. */}
        <section className="relative overflow-hidden border-b border-[var(--color-line)] bg-[var(--color-surface)]">
          <div className="absolute inset-0 hairline-grid opacity-70" aria-hidden="true" />
          <div className="relative mx-auto max-w-[1180px] px-5 sm:px-8 py-16 sm:py-24">
            <p className="eyebrow mb-5">Career fair operations · Career Services Division</p>
            <h1 className="display-xl max-w-3xl">
              The résumé stack is now six characters long.
            </h1>
            <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-[var(--color-ink-soft)]">
              A student reads their code aloud. The recruiter types it in. The full profile,
              résumé and skills open instantly — and the interaction is recorded for Career
              Services before either of them walks away.
            </p>

            <div className="mt-10 flex flex-col sm:flex-row items-start sm:items-center gap-5">
              <div className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-canvas)] px-5 py-4">
                <p className="eyebrow mb-2.5">Spoken across the counter</p>
                <CodeDisplay code="K7PM4T" size="md" />
              </div>
              <ArrowRight className="hidden sm:block text-[var(--color-faint)] shrink-0" size={20} />
              <div className="rounded-[var(--radius-lg)] border border-[var(--color-brand-line)] bg-[var(--color-brand-soft)] px-5 py-4">
                <p className="eyebrow mb-2 text-[var(--color-brand)]">Opens on the recruiter&rsquo;s screen</p>
                <p className="text-[15px] font-semibold">Full candidate profile</p>
                <p className="text-[13px] text-[var(--color-brand)] mt-0.5">
                  Résumé · skills · projects · shortlist
                </p>
              </div>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-3">
              <LinkButton href="/register" size="lg">
                Get your candidate code
              </LinkButton>
              <LinkButton href="/login" variant="secondary" size="lg">
                Recruiter sign-in
              </LinkButton>
            </div>

            <p className="mt-6 text-[13px] text-[var(--color-muted)]">
              No cameras, no scanners, no app to install. A code works when the venue Wi-Fi
              doesn&rsquo;t reach the back row.
            </p>
          </div>
        </section>

        {/* Roles */}
        <section className="mx-auto max-w-[1180px] px-5 sm:px-8 py-16">
          <h2 className="eyebrow mb-8">One event, three vantage points</h2>
          <div className="grid gap-5 md:grid-cols-3">
            {[
              {
                who: "Candidates",
                lead: "Build the profile once.",
                points: [
                  "Structured education, projects and skills",
                  "One résumé, always the current version",
                  "A permanent six-character code",
                  "Register and check in without a queue",
                ],
              },
              {
                who: "Recruiters",
                lead: "Type a code, meet the candidate.",
                points: [
                  "Full profile in one keystroke sequence",
                  "Shortlist and rate without leaving the booth",
                  "Private notes your team can act on",
                  "Export your pipeline when the day ends",
                ],
              },
              {
                who: "Career Services",
                lead: "See the fair as it happens.",
                points: [
                  "Live check-in and engagement counts",
                  "Which employers met which candidates",
                  "Status distribution across the pipeline",
                  "Reports that don't need a spreadsheet",
                ],
              },
            ].map((c) => (
              <div
                key={c.who}
                className="rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-6"
              >
                <p className="eyebrow">{c.who}</p>
                <p className="mt-3 text-[17px] font-semibold tracking-[-0.02em]">{c.lead}</p>
                <ul className="mt-4 space-y-2.5">
                  {c.points.map((p) => (
                    <li key={p} className="flex gap-2.5 text-[13.5px] text-[var(--color-ink-soft)]">
                      <Check size={15} className="mt-[3px] shrink-0 text-[var(--color-brand)]" />
                      <span className="leading-relaxed">{p}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* The sequence — numbered because it genuinely is a sequence. */}
        <section className="border-t border-[var(--color-line)] bg-[var(--color-surface)]">
          <div className="mx-auto max-w-[1180px] px-5 sm:px-8 py-16">
            <h2 className="eyebrow mb-8">A single candidate, end to end</h2>
            <ol className="grid gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
              {[
                ["Before the fair", "The candidate builds a profile, uploads a résumé and registers for the event."],
                ["On arrival", "Check-in is recorded against the event. Career Services watches the count climb."],
                ["At the booth", "The recruiter types the six-character code and the profile opens."],
                ["After the fair", "Shortlists, notes and statuses become the reports Career Services reports on."],
              ].map(([title, body], i) => (
                <li key={title}>
                  <span className="numeric text-[12px] text-[var(--color-signal)]">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-2 text-[15px] font-semibold">{title}</h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--color-muted)]">
                    {body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </main>

      <footer className="border-t border-[var(--color-line)] px-5 sm:px-8 py-6">
        <div className="mx-auto max-w-[1180px] flex flex-col sm:flex-row gap-3 items-center justify-between text-[12.5px] text-[var(--color-muted)]">
          <p>Kiosk · Paperless career fair platform</p>
          <div className="flex gap-5">
            <Link href="/login" className="hover:text-[var(--color-ink)]">
              Sign in
            </Link>
            <Link href="/register" className="hover:text-[var(--color-ink)]">
              Create account
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
