import Link from "next/link";
import { and, count, desc, eq, gte, isNull, sql } from "drizzle-orm";
import { CalendarDays, FileText, UserRound, Eye, CheckCircle2, ArrowRight } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { db } from "@/db";
import {
  candidateInteractions,
  careerEvents,
  checkIns,
  eventRegistrations,
  resumes,
  studentProfiles,
} from "@/db/schema";
import { Container, PageHeader } from "@/components/app-shell";
import { Badge, Card, CardHeader, EmptyState, LinkButton, Stat } from "@/components/ui";
import { CodeDisplay, CopyCode } from "@/components/code-field";
import { formatDate, formatTime, pct } from "@/lib/utils";
import { eventPhase } from "@/lib/events";

export const metadata = { title: "Overview" };
export const dynamic = "force-dynamic";

function completeness(p: {
  summary: string | null;
  program: string | null;
  university: string | null;
  graduationYear: number | null;
  linkedinUrl: string | null;
  location: string | null;
  headline: string | null;
}, hasResume: boolean, skillCount: number, projectCount: number) {
  const checks = [
    Boolean(p.headline),
    Boolean(p.summary),
    Boolean(p.university),
    Boolean(p.program),
    Boolean(p.graduationYear),
    Boolean(p.location),
    Boolean(p.linkedinUrl),
    hasResume,
    skillCount >= 3,
    projectCount >= 1,
  ];
  return { done: checks.filter(Boolean).length, total: checks.length };
}

export default async function StudentHome({
  searchParams,
}: {
  searchParams: Promise<{ welcome?: string }>;
}) {
  const session = await requireRole("STUDENT");
  const { welcome } = await searchParams;

  const profile = await db.query.studentProfiles.findFirst({
    where: eq(studentProfiles.id, session.pid!),
    with: { skills: true, projects: true },
  });
  if (!profile) throw new Error("Candidate profile missing for this account.");

  const [resumeRow] = await db
    .select({ id: resumes.id })
    .from(resumes)
    .where(and(eq(resumes.studentId, profile.id), eq(resumes.isCurrent, true)))
    .limit(1);

  const [engagement] = await db
    .select({
      employers: sql<number>`count(distinct ${candidateInteractions.employerId})::int`,
      views: sql<number>`coalesce(sum(${candidateInteractions.viewCount}),0)::int`,
    })
    .from(candidateInteractions)
    .where(eq(candidateInteractions.studentId, profile.id));

  const registrations = await db
    .select({
      id: careerEvents.id,
      name: careerEvents.name,
      venue: careerEvents.venue,
      startsAt: careerEvents.startsAt,
      endsAt: careerEvents.endsAt,
      checkedIn: sql<boolean>`exists (
        select 1 from check_ins ci
        where ci.student_id = ${profile.id} and ci.event_id = ${careerEvents.id}
      )`,
    })
    .from(eventRegistrations)
    .innerJoin(careerEvents, eq(eventRegistrations.eventId, careerEvents.id))
    .where(
      and(
        eq(eventRegistrations.studentId, profile.id),
        isNull(eventRegistrations.cancelledAt),
        isNull(careerEvents.deletedAt),
      ),
    )
    .orderBy(desc(careerEvents.startsAt))
    .limit(4);

  const c = completeness(profile, Boolean(resumeRow), profile.skills.length, profile.projects.length);
  const ready = c.done === c.total;

  return (
    <Container>
      <PageHeader
        eyebrow={welcome ? "Welcome to Kiosk" : "Your fair"}
        title={welcome ? "Your candidate code is ready" : `Hello, ${session.name.split(" ")[0]}`}
        description={
          welcome
            ? "This is the only thing you need to carry into a career fair. Read it out to a recruiter and your profile opens on their screen."
            : "Everything a recruiter sees when they enter your code, plus where you stand for upcoming fairs."
        }
      />

      <div className="grid gap-5 lg:grid-cols-[380px_minmax(0,1fr)]">
        {/* The credential — the one object this product is about. */}
        <Card className="overflow-hidden animate-rise h-fit">
          <div className="px-6 pt-6 pb-5">
            <p className="eyebrow">Your career fair code</p>
            <div className="mt-4">
              <CodeDisplay code={profile.candidateCode} size="lg" />
            </div>
            <div className="mt-4 flex items-center justify-between">
              <p className="text-[12.5px] text-[var(--color-muted)]">
                Permanent · works at every fair
              </p>
              <CopyCode code={profile.candidateCode} />
            </div>
          </div>

          <div className="perforation" aria-hidden="true" />

          <div className="px-6 py-5 bg-[var(--color-canvas)]">
            <p className="text-[13px] leading-relaxed text-[var(--color-ink-soft)]">
              Recruiters type this in — there&rsquo;s nothing to scan and nothing to print. Say it
              out loud; the code never contains letters that sound alike.
            </p>
          </div>
        </Card>

        <div className="space-y-5 min-w-0">
          {/* Readiness */}
          <Card>
            <CardHeader
              title="Profile readiness"
              description={
                ready
                  ? "Your profile is complete. Recruiters see the full picture."
                  : "Recruiters only see what you've filled in."
              }
              action={
                <Badge tone={ready ? "positive" : "caution"}>
                  <span className="numeric">{pct(c.done, c.total)}%</span>
                </Badge>
              }
            />
            <div className="px-5 py-4">
              <div
                className="h-1.5 w-full rounded-full bg-[var(--color-sunken)] overflow-hidden"
                role="progressbar"
                aria-valuenow={pct(c.done, c.total)}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Profile completeness"
              >
                <div
                  className="h-full rounded-full transition-[width] duration-500"
                  style={{
                    width: `${pct(c.done, c.total)}%`,
                    background: ready ? "var(--color-positive)" : "var(--color-signal)",
                  }}
                />
              </div>
              <p className="mt-3 text-[13px] text-[var(--color-muted)]">
                <span className="numeric">
                  {c.done}/{c.total}
                </span>{" "}
                sections done
              </p>

              {!ready && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <LinkButton href="/student/profile" size="sm" variant="secondary">
                    <UserRound size={14} />
                    Complete profile
                  </LinkButton>
                  {!resumeRow && (
                    <LinkButton href="/student/resume" size="sm" variant="secondary">
                      <FileText size={14} />
                      Upload résumé
                    </LinkButton>
                  )}
                </div>
              )}
            </div>
          </Card>

          {/* Engagement — aggregate only. Recruiter assessments stay private. */}
          <Card>
            <div className="grid grid-cols-2 divide-x divide-[var(--color-line)]">
              <Stat
                label="Employers who opened your profile"
                value={engagement?.employers ?? 0}
                tone="brand"
              />
              <Stat label="Total profile opens" value={engagement?.views ?? 0} />
            </div>
            <div className="px-5 pb-4">
              <p className="text-[11.5px] leading-relaxed text-[var(--color-faint)]">
                How individual recruiters rated you is private to their company and never shown
                here.
              </p>
            </div>
          </Card>

          {/* Registered fairs */}
          <Card>
            <CardHeader
              title="Your career fairs"
              action={
                <Link
                  href="/student/events"
                  className="text-[13px] text-[var(--color-brand)] font-medium hover:underline underline-offset-4 inline-flex items-center gap-1"
                >
                  Browse all <ArrowRight size={13} />
                </Link>
              }
            />
            {registrations.length === 0 ? (
              <EmptyState
                icon={<CalendarDays size={20} />}
                title="You're not registered for a fair yet"
                body="Register for an upcoming fair so recruiters there can pull up your profile with your code."
                action={<LinkButton href="/student/events">See upcoming fairs</LinkButton>}
              />
            ) : (
              <ul className="divide-y divide-[var(--color-line)]">
                {registrations.map((r) => {
                  const phase = eventPhase(r);
                  return (
                    <li key={r.id} className="px-5 py-4 flex items-center gap-4">
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-medium truncate">{r.name}</p>
                        <p className="text-[12.5px] text-[var(--color-muted)]">
                          {formatDate(r.startsAt)} · {formatTime(r.startsAt)} · {r.venue}
                        </p>
                      </div>
                      {r.checkedIn ? (
                        <Badge tone="positive">
                          <CheckCircle2 size={11} /> Checked in
                        </Badge>
                      ) : (
                        <Badge tone={phase === "live" ? "signal" : "neutral"}>
                          {phase === "live" ? "Check in now" : phase === "upcoming" ? "Registered" : "Closed"}
                        </Badge>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </Container>
  );
}
