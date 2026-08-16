import Link from "next/link";
import { CalendarDays, Plus, MapPin } from "lucide-react";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { db } from "@/db";
import { careerEvents } from "@/db/schema";
import { Container, PageHeader } from "@/components/app-shell";
import { Badge, Card, EmptyState, LinkButton } from "@/components/ui";
import { EventRow } from "./row";
import { formatDate, formatTime } from "@/lib/utils";

export const metadata = { title: "Career fairs" };
export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  await requireRole("ADMIN", "COORDINATOR");

  const rows = await db
    .select({
      id: careerEvents.id,
      name: careerEvents.name,
      venue: careerEvents.venue,
      startsAt: careerEvents.startsAt,
      endsAt: careerEvents.endsAt,
      status: careerEvents.status,
      capacity: careerEvents.capacity,
      registered: sql<number>`(
        select count(*)::int from event_registrations er
        where er.event_id = ${careerEvents.id} and er.cancelled_at is null
      )`,
      checkedIn: sql<number>`(
        select count(*)::int from check_ins ci where ci.event_id = ${careerEvents.id}
      )`,
      employerCount: sql<number>`(
        select count(*)::int from employer_events ee where ee.event_id = ${careerEvents.id}
      )`,
      interactions: sql<number>`(
        select count(*)::int from candidate_interactions x where x.event_id = ${careerEvents.id}
      )`,
    })
    .from(careerEvents)
    .where(isNull(careerEvents.deletedAt))
    .orderBy(desc(careerEvents.startsAt));

  return (
    <Container>
      <PageHeader
        eyebrow="Operations"
        title="Career fairs"
        description="Each fair is independent. Candidates register per fair, and recruiter access is scoped to the fairs their company attends."
        actions={
          <LinkButton href="/admin/events/new">
            <Plus size={15} />
            New career fair
          </LinkButton>
        }
      />

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={<CalendarDays size={20} />}
            title="No career fairs yet"
            body="Create a fair, add employer booths, then publish it so candidates can register."
            action={<LinkButton href="/admin/events/new">Create a career fair</LinkButton>}
          />
        </Card>
      ) : (
        <div className="space-y-4">
          {rows.map((e) => (
            <EventRow key={e.id} event={{ ...e, startsAt: e.startsAt.toISOString(), endsAt: e.endsAt.toISOString() }} />
          ))}
        </div>
      )}
    </Container>
  );
}
