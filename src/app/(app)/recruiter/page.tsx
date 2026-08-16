import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { Star, Users, CalendarClock, MapPin } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { db } from "@/db";
import { candidateInteractions, studentProfiles, users } from "@/db/schema";
import { listRecruiterEvents, resolveEvent, eventPhase } from "@/lib/events";
import { Container, PageHeader } from "@/components/app-shell";
import { Badge, Card, EmptyState, LinkButton, Avatar } from "@/components/ui";
import { LookupPanel } from "./lookup-panel";
import { STATUS_META } from "@/lib/status";
import { formatDate, relativeTime } from "@/lib/utils";
import { CodeDisplay } from "@/components/code-field";

export const metadata = { title: "Find candidate" };
export const dynamic = "force-dynamic";

export default async function RecruiterHome({
  searchParams,
}: {
  searchParams: Promise<{ event?: string }>;
}) {
  const session = await requireRole("RECRUITER");
  const { event: requested } = await searchParams;

  const events = session.pid ? await listRecruiterEvents(session.pid) : [];
  const active = resolveEvent(events, requested);

  const recent = active
    ? await db
        .select({
          code: studentProfiles.candidateCode,
          firstName: users.firstName,
          lastName: users.lastName,
          program: studentProfiles.program,
          status: candidateInteractions.status,
          isFavorite: candidateInteractions.isFavorite,
          lastInteractionAt: candidateInteractions.lastInteractionAt,
        })
        .from(candidateInteractions)
        .innerJoin(studentProfiles, eq(candidateInteractions.studentId, studentProfiles.id))
        .innerJoin(users, eq(studentProfiles.userId, users.id))
        .where(
          and(
            eq(candidateInteractions.recruiterId, session.pid!),
            eq(candidateInteractions.eventId, active.id),
          ),
        )
        .orderBy(desc(candidateInteractions.lastInteractionAt))
        .limit(6)
    : [];

  const phase = active ? eventPhase(active) : null;

  return (
    <Container>
      <PageHeader
        eyebrow="At the booth"
        title="Find a candidate"
        description="Ask for the six-character code on the candidate's screen and type it below. Their full profile opens immediately."
        actions={
          events.length > 1 ? (
            <form className="flex items-center gap-2">
              <label htmlFor="event" className="eyebrow">
                Fair
              </label>
              <select
                id="event"
                name="event"
                defaultValue={active?.id}
                className="h-9 rounded-[var(--radius-sm)] border border-[var(--color-line-strong)] bg-[var(--color-surface)] px-2.5 text-[13px]"
              >
                {events.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.name}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                className="h-9 px-3 rounded-[var(--radius-sm)] border border-[var(--color-line-strong)] bg-[var(--color-surface)] text-[13px] hover:bg-[var(--color-sunken)]"
              >
                Switch
              </button>
            </form>
          ) : null
        }
      />

      {!active ? (
        <Card>
          <EmptyState
            icon={<CalendarClock size={20} />}
            title="You're not assigned to a fair yet"
            body="Career Services assigns recruiters to the fairs their company is attending. Once you're assigned, candidate lookup opens up here."
          />
        </Card>
      ) : (
        <>
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            {/* Hero lookup */}
            <Card className="relative overflow-hidden">
              <div className="absolute inset-0 hairline-grid opacity-60" aria-hidden="true" />
              <div className="relative px-5 sm:px-8 py-8 sm:py-10">
                <LookupPanel eventId={active.id} eventName={active.name} />
              </div>
            </Card>

            {/* Fair context */}
            <div className="space-y-4">
              <Card className="p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="eyebrow">Recruiting at</p>
                    <h2 className="mt-1.5 text-[15px] font-semibold leading-snug">{active.name}</h2>
                  </div>
                  <Badge
                    tone={phase === "live" ? "positive" : phase === "upcoming" ? "info" : "neutral"}
                  >
                    {phase === "live" ? "Live now" : phase === "upcoming" ? "Upcoming" : "Closed"}
                  </Badge>
                </div>
                <dl className="mt-4 space-y-2.5 text-[13px]">
                  <div className="flex gap-2.5 text-[var(--color-muted)]">
                    <CalendarClock size={15} className="mt-[2px] shrink-0" />
                    <dd className="text-[var(--color-ink-soft)]">{formatDate(active.startsAt)}</dd>
                  </div>
                  <div className="flex gap-2.5 text-[var(--color-muted)]">
                    <MapPin size={15} className="mt-[2px] shrink-0" />
                    <dd className="text-[var(--color-ink-soft)]">{active.venue}</dd>
                  </div>
                </dl>
              </Card>

              <Card className="p-5">
                <p className="eyebrow mb-3">Reading a code aloud</p>
                <p className="text-[13px] leading-relaxed text-[var(--color-muted)]">
                  Codes never contain <span className="font-mono text-[var(--color-ink)]">O</span>,{" "}
                  <span className="font-mono text-[var(--color-ink)]">0</span>,{" "}
                  <span className="font-mono text-[var(--color-ink)]">I</span>,{" "}
                  <span className="font-mono text-[var(--color-ink)]">1</span>,{" "}
                  <span className="font-mono text-[var(--color-ink)]">L</span> or{" "}
                  <span className="font-mono text-[var(--color-ink)]">U</span> — so if you hear one
                  of those, it&rsquo;s something else.
                </p>
              </Card>
            </div>
          </div>

          {/* Recently opened */}
          <div className="mt-8">
            <div className="flex items-baseline justify-between gap-4 mb-3">
              <h2 className="eyebrow">Opened at this fair</h2>
              <Link
                href="/recruiter/pipeline"
                className="text-[13px] text-[var(--color-brand)] font-medium hover:underline underline-offset-4"
              >
                View full pipeline
              </Link>
            </div>

            {recent.length === 0 ? (
              <Card>
                <EmptyState
                  icon={<Users size={20} />}
                  title="No candidates opened yet"
                  body="Candidates you look up during this fair appear here so you can jump back into a profile without retyping the code."
                />
              </Card>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {recent.map((r) => (
                  <Link
                    key={r.code}
                    href={`/recruiter/candidate/${r.code}?event=${active.id}`}
                    className="group rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-4 shadow-[var(--shadow-card)] transition-[border-color,box-shadow] hover:border-[var(--color-brand-line)] hover:shadow-[var(--shadow-raised)]"
                  >
                    <div className="flex items-start gap-3">
                      <Avatar name={`${r.firstName} ${r.lastName}`} size={38} />
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-medium truncate">
                          {r.firstName} {r.lastName}
                        </p>
                        <p className="text-[12.5px] text-[var(--color-muted)] truncate">
                          {r.program ?? "Programme not set"}
                        </p>
                      </div>
                      {r.isFavorite && (
                        <Star
                          size={15}
                          className="shrink-0 text-[var(--color-signal)] fill-[var(--color-signal)]"
                        />
                      )}
                    </div>
                    <div className="mt-3.5 flex items-center justify-between gap-2">
                      <CodeDisplay code={r.code} size="sm" />
                      <Badge tone={STATUS_META[r.status].tone}>{STATUS_META[r.status].label}</Badge>
                    </div>
                    <p className="mt-2.5 text-[11.5px] text-[var(--color-faint)]">
                      {relativeTime(r.lastInteractionAt)}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </Container>
  );
}
