import { requireRole } from "@/lib/auth";
import { listAdminEvents, resolveEvent } from "@/lib/events";
import {
  activityByHour,
  employerEngagement,
  eventHeadline,
  mostEngagedCandidates,
  recruiterActivity,
  registrationTrend,
  statusDistribution,
} from "@/lib/analytics";
import { Container, PageHeader } from "@/components/app-shell";
import { Card, CardHeader, EmptyState, Stat, Table, Td, Th, Tr } from "@/components/ui";
import { AreaChart, BarChart, DistributionBar, RankedBars } from "@/components/charts";
import { EventSwitcher } from "@/components/event-switcher";
import { STATUS_META, STATUS_ORDER } from "@/lib/status";
import { BarChart3 } from "lucide-react";
import { pct } from "@/lib/utils";

export const metadata = { title: "Analytics" };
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

export default async function AnalyticsPage({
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
        <PageHeader eyebrow="Insight" title="Analytics" />
        <Card>
          <EmptyState
            icon={<BarChart3 size={20} />}
            title="Nothing to analyse yet"
            body="Analytics are scoped to a single career fair. Create and run a fair to see engagement data here."
          />
        </Card>
      </Container>
    );
  }

  const [headline, statuses, employers, recruiters, trend, hourly, candidates] = await Promise.all([
    eventHeadline(active.id),
    statusDistribution(active.id),
    employerEngagement(active.id, 12),
    recruiterActivity(active.id, 12),
    registrationTrend(active.id),
    activityByHour(active.id),
    mostEngagedCandidates(active.id, 10),
  ]);

  const statusMap = new Map(statuses.map((s) => [s.status, s.n]));
  const conversion = pct(headline.shortlisted, headline.interactions);

  return (
    <Container>
      <PageHeader
        eyebrow="Insight"
        title="Analytics"
        description="Scoped to one fair. Figures never blend across events."
        actions={
          <EventSwitcher events={events.map((e) => ({ id: e.id, name: e.name }))} current={active.id} />
        }
      />

      <Card>
        <CardHeader title={active.name} description="Headline outcomes" />
        <div className="grid grid-cols-2 sm:grid-cols-5 divide-x divide-y sm:divide-y-0 divide-[var(--color-line)]">
          <Stat label="Interactions" value={headline.interactions} tone="brand" />
          <Stat label="Candidates met" value={headline.candidatesMet} sub={`${pct(headline.candidatesMet, headline.checkedIn)}% of attendees`} />
          <Stat label="Favourited" value={headline.favorites} tone="signal" />
          <Stat label="Shortlisted+" value={headline.shortlisted} sub={`${conversion}% conversion`} />
          <Stat label="Offers" value={headline.offers} />
        </div>
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Booth activity by hour" description="First-time profile opens per hour." />
          <div className="px-5 py-5">
            <BarChart data={hourly} accent="var(--color-signal)" />
          </div>
        </Card>

        <Card>
          <CardHeader title="Status distribution" description="Where candidates ended up." />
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
          <CardHeader title="Registration build-up" description="Cumulative candidate sign-ups." />
          <div className="px-5 py-5">
            <AreaChart data={trend} />
          </div>
        </Card>

        <Card>
          <CardHeader title="Employer engagement" description="Distinct candidates seen." />
          <div className="px-5 py-5 max-h-[420px] overflow-y-auto scroll-slim">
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
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <CardHeader title="Recruiter activity" description="Who worked the floor hardest." />
          <Table>
            <thead>
              <tr>
                <Th>Recruiter</Th>
                <Th>Employer</Th>
                <Th align="right">Met</Th>
                <Th align="right">Shortlisted</Th>
              </tr>
            </thead>
            <tbody>
              {recruiters.map((r) => (
                <Tr key={r.recruiterId}>
                  <Td>
                    <span className="text-[13px] font-medium">
                      {r.firstName} {r.lastName}
                    </span>
                  </Td>
                  <Td>
                    <span className="text-[13px] text-[var(--color-muted)]">{r.employer}</span>
                  </Td>
                  <Td align="right">
                    <span className="numeric text-[13px]">{r.candidates}</span>
                  </Td>
                  <Td align="right">
                    <span className="numeric text-[13px]">{r.shortlisted}</span>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>

        <Card className="overflow-hidden">
          <CardHeader title="Candidate demand" description="Ranked by distinct employers met." />
          <Table>
            <thead>
              <tr>
                <Th>Candidate</Th>
                <Th>Code</Th>
                <Th align="right">Employers</Th>
                <Th align="right">Shortlists</Th>
              </tr>
            </thead>
            <tbody>
              {candidates.map((c) => (
                <Tr key={c.code}>
                  <Td>
                    <span className="text-[13px] font-medium">
                      {c.firstName} {c.lastName}
                    </span>
                    <span className="block text-[12px] text-[var(--color-muted)]">
                      {c.program ?? "—"}
                    </span>
                  </Td>
                  <Td>
                    <span className="numeric text-[12.5px] tracking-[0.08em]">{c.code}</span>
                  </Td>
                  <Td align="right">
                    <span className="numeric text-[13px]">{c.employers}</span>
                  </Td>
                  <Td align="right">
                    <span className="numeric text-[13px]">{c.shortlists}</span>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </Container>
  );
}
