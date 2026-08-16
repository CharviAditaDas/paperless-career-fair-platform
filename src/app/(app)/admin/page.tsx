import Link from "next/link";
import { CalendarDays, ArrowRight, Users } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { listAdminEvents, resolveEvent, eventPhase } from "@/lib/events";
import {
  activityByHour,
  employerEngagement,
  eventHeadline,
  mostEngagedCandidates,
  registrationTrend,
  statusDistribution,
} from "@/lib/analytics";
import { Container, PageHeader } from "@/components/app-shell";
import { Badge, Card, CardHeader, EmptyState, LinkButton, Stat } from "@/components/ui";
import { AreaChart, BarChart, DistributionBar, Gauge, RankedBars } from "@/components/charts";
import { EventSwitcher } from "@/components/event-switcher";
import { STATUS_META, STATUS_ORDER } from "@/lib/status";
import { formatDate, formatTime, pct } from "@/lib/utils";

export const metadata = { title: "Fair overview" };
export const dynamic = "force-dynamic";

const STATUS_COLOR: Record<string, string> = {
  VIEWED: "#9aa2ac",
  INTERESTED: "#285a86",
  SHORTLISTED: "#0c3b3d",
  INTERVIEW: "#a86a20",
  FOLLOW_UP: "#8f6a11",
  OFFER: "#1a6f47",
  HIRED: "#12583a",
  REJECTED: "#9d2f27",
};

export default async function AdminDashboard({
  searchParams,
}: {
  searchParams: Promise<{ event?: string }>;
}) {
  await requireRole("ADMIN", "COORDINATOR");
  const { event } = await searchParams;

  const events = await listAdminEvents();
  const active = resolveEvent(events, event);

  if (!active) {
    return (
      <Container>
        <PageHeader eyebrow="Operations" title="Fair overview" />
        <Card>
          <EmptyState
            icon={<CalendarDays size={20} />}
            title="No career fairs yet"
            body="Create your first fair to open registration for candidates and assign employer booths."
            action={<LinkButton href="/admin/events/new">Create a career fair</LinkButton>}
          />
        </Card>
      </Container>
    );
  }

  const [headline, statuses, employers, trend, hourly, topCandidates] = await Promise.all([
    eventHeadline(active.id),
    statusDistribution(active.id),
    employerEngagement(active.id, 6),
    registrationTrend(active.id),
    activityByHour(active.id),
    mostEngagedCandidates(active.id, 6),
  ]);

  const phase = eventPhase(active);
  const statusMap = new Map(statuses.map((s) => [s.status, s.n]));

  return (
    <Container>
      <PageHeader
        eyebrow="Operations"
        title={active.name}
        description={`${formatDate(active.startsAt)} · ${formatTime(active.startsAt)}–${formatTime(active.endsAt)} · ${active.venue}`}
        actions={
          <div className="flex items-center gap-3">
            <Badge tone={phase === "live" ? "positive" : phase === "upcoming" ? "info" : "neutral"}>
              {phase === "live" ? "Live now" : phase === "upcoming" ? "Upcoming" : "Closed"}
            </Badge>
            <EventSwitcher
              events={events.map((e) => ({ id: e.id, name: e.name }))}
              current={active.id}
            />
          </div>
        }
      />

      {/* Headline metrics — grouped, not a flat grid of numbers. */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Card>
          <CardHeader title="Participation" description="Candidates and employers at this fair." />
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-[var(--color-line)]">
            <Stat label="Registered" value={headline.registered} tone="brand" sub={`of ${headline.totalStudents} candidates`} />
            <Stat label="Checked in" value={headline.checkedIn} sub={`${pct(headline.checkedIn, headline.registered)}% turnout`} />
            <Stat label="Employers" value={headline.employers} />
            <Stat label="Recruiters" value={headline.recruiters} />
          </div>
        </Card>

        <Card className="grid place-items-center p-5">
          <Gauge value={headline.checkedIn} total={headline.registered} label="Check-in rate" />
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Recruitment engagement"
            description="Every figure here comes from recorded booth interactions."
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-y sm:divide-y-0 divide-[var(--color-line)]">
            <Stat label="Interactions" value={headline.interactions} tone="brand" />
            <Stat label="Candidates met" value={headline.candidatesMet} />
            <Stat label="Favourited" value={headline.favorites} tone="signal" />
            <Stat label="Shortlisted+" value={headline.shortlisted} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Pipeline distribution" />
          <div className="px-5 py-5">
            <DistributionBar
              segments={STATUS_ORDER.map((s) => ({
                label: STATUS_META[s].label,
                value: statusMap.get(s) ?? 0,
                color: STATUS_COLOR[s]!,
              }))}
            />
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Registration build-up"
            description="Cumulative sign-ups since registration opened."
          />
          <div className="px-5 py-5">
            <AreaChart data={trend} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Booth activity by hour" description="When candidates were being seen." />
          <div className="px-5 py-5">
            <BarChart data={hourly} accent="var(--color-signal)" />
          </div>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Employer engagement"
            description="Distinct candidates seen per company."
            action={
              <Link
                href="/admin/analytics"
                className="text-[13px] font-medium text-[var(--color-brand)] hover:underline underline-offset-4 inline-flex items-center gap-1"
              >
                Full analytics <ArrowRight size={13} />
              </Link>
            }
          />
          <div className="px-5 py-5">
            <RankedBars
              rows={employers.map((e) => ({
                label: e.name,
                sub: e.industry,
                value: e.candidates,
                secondary: e.shortlisted,
              }))}
            />
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Most-seen candidates"
            description="Ranked by how many companies opened their profile."
          />
          {topCandidates.length === 0 ? (
            <EmptyState
              icon={<Users size={20} />}
              title="No candidate activity yet"
              body="Once recruiters start entering codes at the booths, the busiest candidates surface here."
            />
          ) : (
            <ul className="divide-y divide-[var(--color-line)]">
              {topCandidates.map((c) => (
                <li key={c.code} className="px-5 py-3.5 flex items-center gap-3">
                  <span className="numeric text-[12px] tracking-[0.08em] text-[var(--color-signal)] shrink-0">
                    {c.code}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-medium truncate">
                      {c.firstName} {c.lastName}
                    </p>
                    <p className="text-[12px] text-[var(--color-muted)] truncate">
                      {c.program ?? "Programme not set"}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="numeric text-[14px] font-semibold">{c.employers}</p>
                    <p className="text-[11px] text-[var(--color-faint)]">employers</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </Container>
  );
}
