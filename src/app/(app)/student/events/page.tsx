import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { CalendarDays, MapPin, Clock, Building2 } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { db } from "@/db";
import { careerEvents, employerEvents, eventRegistrations } from "@/db/schema";
import { Container, PageHeader } from "@/components/app-shell";
import { Badge, Card, EmptyState } from "@/components/ui";
import { EventCardActions } from "./actions";
import { formatDate, formatTime } from "@/lib/utils";
import { eventPhase, registrationOpen } from "@/lib/events";

export const metadata = { title: "Career fairs" };
export const dynamic = "force-dynamic";

export default async function StudentEventsPage() {
  const session = await requireRole("STUDENT");

  const rows = await db
    .select({
      id: careerEvents.id,
      name: careerEvents.name,
      description: careerEvents.description,
      venue: careerEvents.venue,
      startsAt: careerEvents.startsAt,
      endsAt: careerEvents.endsAt,
      registrationOpensAt: careerEvents.registrationOpensAt,
      registrationClosesAt: careerEvents.registrationClosesAt,
      capacity: careerEvents.capacity,
      employerCount: sql<number>`(
        select count(*)::int from employer_events ee where ee.event_id = ${careerEvents.id}
      )`,
      registeredCount: sql<number>`(
        select count(*)::int from event_registrations er
        where er.event_id = ${careerEvents.id} and er.cancelled_at is null
      )`,
      isRegistered: sql<boolean>`exists (
        select 1 from event_registrations er
        where er.event_id = ${careerEvents.id}
          and er.student_id = ${session.pid!}
          and er.cancelled_at is null
      )`,
      isCheckedIn: sql<boolean>`exists (
        select 1 from check_ins ci
        where ci.event_id = ${careerEvents.id} and ci.student_id = ${session.pid!}
      )`,
    })
    .from(careerEvents)
    .where(and(eq(careerEvents.status, "PUBLISHED"), isNull(careerEvents.deletedAt)))
    .orderBy(asc(careerEvents.startsAt));

  return (
    <Container>
      <PageHeader
        eyebrow="Career fairs"
        title="Where your code will work"
        description="Recruiters can only open your profile at fairs you're registered for. Register first, then check in when you arrive."
      />

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarDays size={20} />}
            title="No fairs published yet"
            body="Career Services publishes fairs a few weeks ahead. You'll be able to register from here as soon as one opens."
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {rows.map((e) => {
            const phase = eventPhase(e);
            const open = registrationOpen(e);
            const full = Boolean(e.capacity && e.registeredCount >= e.capacity);

            return (
              <Card key={e.id} className="overflow-hidden">
                <div className="p-5 sm:p-6 flex flex-col lg:flex-row gap-6">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-[17px] font-semibold tracking-[-0.02em]">{e.name}</h2>
                      <Badge
                        tone={phase === "live" ? "positive" : phase === "upcoming" ? "info" : "neutral"}
                      >
                        {phase === "live" ? "Happening now" : phase === "upcoming" ? "Upcoming" : "Closed"}
                      </Badge>
                      {e.isRegistered && <Badge tone="brand">Registered</Badge>}
                      {e.isCheckedIn && <Badge tone="positive">Checked in</Badge>}
                    </div>

                    {e.description && (
                      <p className="mt-2.5 text-[13.5px] leading-relaxed text-[var(--color-muted)] max-w-2xl">
                        {e.description}
                      </p>
                    )}

                    <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[13px] text-[var(--color-ink-soft)]">
                      <div className="flex items-center gap-2">
                        <CalendarDays size={14} className="text-[var(--color-faint)]" />
                        <dd>{formatDate(e.startsAt)}</dd>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock size={14} className="text-[var(--color-faint)]" />
                        <dd>
                          {formatTime(e.startsAt)} – {formatTime(e.endsAt)}
                        </dd>
                      </div>
                      <div className="flex items-center gap-2">
                        <MapPin size={14} className="text-[var(--color-faint)]" />
                        <dd>{e.venue}</dd>
                      </div>
                      <div className="flex items-center gap-2">
                        <Building2 size={14} className="text-[var(--color-faint)]" />
                        <dd>
                          <span className="numeric">{e.employerCount}</span> employers
                        </dd>
                      </div>
                    </dl>

                    <p className="mt-3 text-[12px] text-[var(--color-faint)]">
                      {open
                        ? `Registration closes ${formatDate(e.registrationClosesAt)}`
                        : phase === "closed"
                          ? "This fair has ended"
                          : `Registration ${Date.now() < +new Date(e.registrationOpensAt) ? "opens" : "closed"} ${formatDate(
                              Date.now() < +new Date(e.registrationOpensAt)
                                ? e.registrationOpensAt
                                : e.registrationClosesAt,
                            )}`}
                      {e.capacity ? ` · ${e.registeredCount}/${e.capacity} registered` : ""}
                    </p>
                  </div>

                  <div className="lg:w-[230px] shrink-0 lg:border-l lg:border-[var(--color-line)] lg:pl-6 flex lg:flex-col items-stretch justify-center">
                    <EventCardActions
                      eventId={e.id}
                      eventName={e.name}
                      isRegistered={e.isRegistered}
                      isCheckedIn={e.isCheckedIn}
                      canRegister={open && !full}
                      full={full}
                      phase={phase}
                    />
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </Container>
  );
}
