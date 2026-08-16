import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, Users, CheckCircle2 } from "lucide-react";
import { and, asc, desc, eq, isNull, sql } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { db } from "@/db";
import {
  careerEvents,
  checkIns,
  employerEvents,
  employers,
  eventRegistrations,
  studentProfiles,
  users,
} from "@/db/schema";
import { Container, PageHeader } from "@/components/app-shell";
import { Badge, Card, CardHeader, Stat, Table, Td, Th, Tr, Avatar, EmptyState } from "@/components/ui";
import { EmployerToggle } from "./employer-toggle";
import { formatDate, formatDateTime, formatTime, pct } from "@/lib/utils";
import { eventPhase } from "@/lib/events";

export const dynamic = "force-dynamic";

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireRole("ADMIN", "COORDINATOR");
  const { id } = await params;

  const [event] = await db
    .select()
    .from(careerEvents)
    .where(and(eq(careerEvents.id, id), isNull(careerEvents.deletedAt)))
    .limit(1);
  if (!event) notFound();

  const [allEmployers, attending, registrants, counts] = await Promise.all([
    db.select().from(employers).where(isNull(employers.deletedAt)).orderBy(asc(employers.name)),
    db.select({ employerId: employerEvents.employerId }).from(employerEvents).where(eq(employerEvents.eventId, id)),
    db
      .select({
        code: studentProfiles.candidateCode,
        firstName: users.firstName,
        lastName: users.lastName,
        program: studentProfiles.program,
        registeredAt: eventRegistrations.registeredAt,
        checkedInAt: sql<Date | null>`(
          select ci.checked_in_at from check_ins ci
          where ci.student_id = ${studentProfiles.id} and ci.event_id = ${id}
        )`,
        interactions: sql<number>`(
          select count(*)::int from candidate_interactions x
          where x.student_id = ${studentProfiles.id} and x.event_id = ${id}
        )`,
      })
      .from(eventRegistrations)
      .innerJoin(studentProfiles, eq(eventRegistrations.studentId, studentProfiles.id))
      .innerJoin(users, eq(studentProfiles.userId, users.id))
      .where(and(eq(eventRegistrations.eventId, id), isNull(eventRegistrations.cancelledAt)))
      .orderBy(desc(eventRegistrations.registeredAt))
      .limit(100),
    db
      .select({
        registered: sql<number>`(select count(*)::int from event_registrations er where er.event_id = ${id} and er.cancelled_at is null)`,
        checkedIn: sql<number>`(select count(*)::int from check_ins ci where ci.event_id = ${id})`,
        interactions: sql<number>`(select count(*)::int from candidate_interactions x where x.event_id = ${id})`,
      })
      .from(careerEvents)
      .where(eq(careerEvents.id, id))
      .limit(1),
  ]);

  const attendingIds = new Set(attending.map((a) => a.employerId));
  const c = counts[0] ?? { registered: 0, checkedIn: 0, interactions: 0 };
  const phase = eventPhase(event);

  return (
    <Container>
      <Link
        href="/admin/events"
        className="inline-flex items-center gap-1.5 text-[13px] text-[var(--color-muted)] hover:text-[var(--color-ink)] mb-5"
      >
        <ArrowLeft size={14} />
        All career fairs
      </Link>

      <PageHeader
        eyebrow={event.status === "PUBLISHED" ? "Published" : event.status}
        title={event.name}
        description={`${formatDate(event.startsAt)} · ${formatTime(event.startsAt)}–${formatTime(event.endsAt)} · ${event.venue}`}
        actions={
          <Badge tone={phase === "live" ? "positive" : phase === "upcoming" ? "info" : "neutral"}>
            {phase === "live" ? "Live now" : phase === "upcoming" ? "Upcoming" : "Closed"}
          </Badge>
        }
      />

      <Card>
        <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-[var(--color-line)]">
          <Stat label="Registered" value={c.registered} tone="brand" sub={event.capacity ? `of ${event.capacity}` : "No cap"} />
          <Stat label="Checked in" value={c.checkedIn} sub={`${pct(c.checkedIn, c.registered)}% turnout`} />
          <Stat label="Employer booths" value={attendingIds.size} />
          <Stat label="Interactions" value={c.interactions} />
        </div>
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_360px]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Registered candidates"
            description={`${registrants.length} shown${c.registered > registrants.length ? ` of ${c.registered}` : ""}`}
          />
          {registrants.length === 0 ? (
            <EmptyState
              icon={<Users size={20} />}
              title="No registrations yet"
              body="Publish the fair and candidates will be able to register from their portal."
            />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Candidate</Th>
                  <Th>Code</Th>
                  <Th>Check-in</Th>
                  <Th align="right">Met by</Th>
                </tr>
              </thead>
              <tbody>
                {registrants.map((r) => (
                  <Tr key={r.code}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <Avatar name={`${r.firstName} ${r.lastName}`} size={30} />
                        <div className="min-w-0">
                          <p className="font-medium truncate text-[13.5px]">
                            {r.firstName} {r.lastName}
                          </p>
                          <p className="text-[12px] text-[var(--color-muted)] truncate">
                            {r.program ?? "—"}
                          </p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <span className="numeric text-[13px] tracking-[0.08em]">{r.code}</span>
                    </Td>
                    <Td>
                      {r.checkedInAt ? (
                        <span className="inline-flex items-center gap-1.5 text-[12.5px] text-[var(--color-positive)]">
                          <CheckCircle2 size={13} />
                          {formatTime(r.checkedInAt)}
                        </span>
                      ) : (
                        <span className="text-[12.5px] text-[var(--color-faint)]">Not arrived</span>
                      )}
                    </Td>
                    <Td align="right">
                      <span className="numeric text-[13px]">{r.interactions}</span>
                      <span className="text-[12px] text-[var(--color-faint)]"> employers</span>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>

        <Card className="h-fit">
          <CardHeader
            title="Employer booths"
            description="Only these companies can open candidate profiles at this fair."
          />
          <div className="max-h-[560px] overflow-y-auto scroll-slim divide-y divide-[var(--color-line)]">
            {allEmployers.map((emp) => (
              <EmployerToggle
                key={emp.id}
                eventId={id}
                employerId={emp.id}
                name={emp.name}
                industry={emp.industry}
                attending={attendingIds.has(emp.id)}
              />
            ))}
          </div>
        </Card>
      </div>
    </Container>
  );
}
