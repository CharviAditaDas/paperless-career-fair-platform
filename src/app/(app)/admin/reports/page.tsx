import { Download, FileSpreadsheet, Lock } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { listAdminEvents, resolveEvent } from "@/lib/events";
import { Container, PageHeader } from "@/components/app-shell";
import { Card, CardHeader, LinkButton, Badge } from "@/components/ui";
import { EventSwitcher } from "@/components/event-switcher";

export const metadata = { title: "Reports" };
export const dynamic = "force-dynamic";

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ event?: string }>;
}) {
  await requireRole("ADMIN", "COORDINATOR");
  const { event } = await searchParams;
  const events = await listAdminEvents();
  const active = resolveEvent(events, event);

  const platformReports = [
    { type: "candidates", title: "Candidate directory", body: "Every candidate account with programme, résumé status and how many employers they've met." },
    { type: "employers", title: "Employer register", body: "All companies with recruiter counts, fairs attended and candidate reach." },
    { type: "event-participation", title: "Event participation", body: "Registration, check-in rate and interaction volume for every fair on record." },
  ];

  const eventReports = [
    { type: "employer-engagement", title: "Employer engagement", body: "Which companies saw the most candidates at this fair." },
    { type: "recruiter-engagement", title: "Recruiter engagement", body: "Individual recruiter activity and shortlisting at this fair." },
    { type: "status-distribution", title: "Status distribution", body: "How candidates were staged across the pipeline." },
    { type: "check-ins", title: "Check-in register", body: "Registered candidates with arrival times and attendance flag." },
  ];

  return (
    <Container>
      <PageHeader
        eyebrow="Insight"
        title="Reports"
        description="Every export is generated live from the database and recorded in the audit trail."
        actions={
          <EventSwitcher events={events.map((e) => ({ id: e.id, name: e.name }))} current={active?.id ?? ""} />
        }
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Platform reports" description="Across all career fairs." />
          <ul className="divide-y divide-[var(--color-line)]">
            {platformReports.map((r) => (
              <li key={r.type} className="px-5 py-4 flex items-start gap-4">
                <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
                  <FileSpreadsheet size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-medium">{r.title}</p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-[var(--color-muted)]">
                    {r.body}
                  </p>
                </div>
                <LinkButton
                  href={`/api/reports/${r.type}`}
                  variant="secondary"
                  size="sm"
                  prefetch={false}
                  className="shrink-0"
                >
                  <Download size={13} />
                  CSV
                </LinkButton>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader
            title="Fair reports"
            description={active ? `Scoped to ${active.name}` : "Create a fair to enable these."}
          />
          <ul className="divide-y divide-[var(--color-line)]">
            {eventReports.map((r) => (
              <li key={r.type} className="px-5 py-4 flex items-start gap-4">
                <span className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-[var(--color-signal-soft)] text-[var(--color-signal)]">
                  <FileSpreadsheet size={16} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[14px] font-medium">{r.title}</p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-[var(--color-muted)]">
                    {r.body}
                  </p>
                </div>
                {active ? (
                  <LinkButton
                    href={`/api/reports/${r.type}?event=${active.id}`}
                    variant="secondary"
                    size="sm"
                    prefetch={false}
                    className="shrink-0"
                  >
                    <Download size={13} />
                    CSV
                  </LinkButton>
                ) : (
                  <Badge>Unavailable</Badge>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card className="mt-5">
        <div className="flex items-start gap-3.5 px-5 py-4">
          <Lock size={16} className="mt-0.5 shrink-0 text-[var(--color-muted)]" />
          <div>
            <p className="text-[13.5px] font-medium">Recruiter notes are excluded from every report</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--color-muted)] max-w-2xl">
              Notes are a company&rsquo;s private commercial assessment of a candidate. They stay
              with the employer that wrote them and are not exposed through administrative exports,
              analytics or the candidate&rsquo;s own portal.
            </p>
          </div>
        </div>
      </Card>
    </Container>
  );
}
