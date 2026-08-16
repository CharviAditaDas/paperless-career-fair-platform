import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { ScanLine, CalendarDays } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { db } from "@/db";
import { careerEvents, checkIns, studentProfiles, users } from "@/db/schema";
import { listAdminEvents, resolveEvent, eventPhase } from "@/lib/events";
import { Container, PageHeader } from "@/components/app-shell";
import { Badge, Card, CardHeader, EmptyState, Stat } from "@/components/ui";
import { Gauge } from "@/components/charts";
import { EventSwitcher } from "@/components/event-switcher";
import { DeskPanel } from "./panel";
import { formatTime, pct } from "@/lib/utils";

export const metadata = { title: "Check-in desk" };
export const dynamic = "force-dynamic";

export default async function DeskPage({
  searchParams,
}: {
  searchParams: Promise<{ event?: string }>;
}) {
  await requireRole("VOLUNTEER", "COORDINATOR", "ADMIN");
  const { event } = await searchParams;

  const events = (await listAdminEvents()).filter((e) => e.status === "PUBLISHED");
  const active = resolveEvent(events, event);

  if (!active) {
    return (
      <Container>
        <PageHeader eyebrow="Event floor" title="Check-in desk" />
        <Card>
          <EmptyState
            icon={<CalendarDays size={20} />}
            title="No published fair to work"
            body="The desk opens once Career Services publishes a career fair."
          />
        </Card>
      </Container>
    );
  }

  const [counts] = await db
    .select({
      registered: sql<number>`(select count(*)::int from event_registrations er where er.event_id = ${active.id} and er.cancelled_at is null)`,
      checkedIn: sql<number>`(select count(*)::int from check_ins ci where ci.event_id = ${active.id})`,
    })
    .from(careerEvents)
    .where(eq(careerEvents.id, active.id))
    .limit(1);

  const recent = await db
    .select({
      code: studentProfiles.candidateCode,
      firstName: users.firstName,
      lastName: users.lastName,
      program: studentProfiles.program,
      checkedInAt: checkIns.checkedInAt,
    })
    .from(checkIns)
    .innerJoin(studentProfiles, eq(checkIns.studentId, studentProfiles.id))
    .innerJoin(users, eq(studentProfiles.userId, users.id))
    .where(eq(checkIns.eventId, active.id))
    .orderBy(desc(checkIns.checkedInAt))
    .limit(12);

  const c = counts ?? { registered: 0, checkedIn: 0 };
  const phase = eventPhase(active);

  return (
    <Container>
      <PageHeader
        eyebrow="Event floor"
        title="Check-in desk"
        description="Ask each candidate for their six-character code as they arrive. No scanner needed."
        actions={
          <div className="flex items-center gap-3">
            <Badge tone={phase === "live" ? "positive" : phase === "upcoming" ? "info" : "neutral"}>
              {phase === "live" ? "Doors open" : phase === "upcoming" ? "Not started" : "Closed"}
            </Badge>
            <EventSwitcher events={events.map((e) => ({ id: e.id, name: e.name }))} current={active.id} />
          </div>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="relative overflow-hidden">
          <div className="absolute inset-0 hairline-grid opacity-60" aria-hidden="true" />
          <div className="relative px-5 sm:px-8 py-8">
            <DeskPanel eventId={active.id} eventName={active.name} />
          </div>
        </Card>

        <div className="space-y-4">
          <Card className="grid place-items-center py-5">
            <Gauge value={c.checkedIn} total={c.registered} label="Arrived" />
          </Card>
          <Card>
            <div className="grid grid-cols-2 divide-x divide-[var(--color-line)]">
              <Stat label="Registered" value={c.registered} />
              <Stat label="Still expected" value={Math.max(c.registered - c.checkedIn, 0)} tone="signal" />
            </div>
          </Card>
        </div>
      </div>

      <Card className="mt-5">
        <CardHeader title="Recent arrivals" description="Most recent first." />
        {recent.length === 0 ? (
          <EmptyState
            icon={<ScanLine size={20} />}
            title="Nobody has checked in yet"
            body="The first candidate you check in will appear here, so you can confirm the desk is recording correctly."
          />
        ) : (
          <ul className="divide-y divide-[var(--color-line)]">
            {recent.map((r) => (
              <li key={r.code} className="px-5 py-3 flex items-center gap-4">
                <span className="numeric text-[12.5px] tracking-[0.08em] text-[var(--color-signal)] shrink-0">
                  {r.code}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-medium truncate">
                    {r.firstName} {r.lastName}
                  </p>
                  <p className="text-[12px] text-[var(--color-muted)] truncate">
                    {r.program ?? "Programme not set"}
                  </p>
                </div>
                <span className="numeric text-[12.5px] text-[var(--color-muted)] shrink-0">
                  {formatTime(r.checkedInAt)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </Container>
  );
}
