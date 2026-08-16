import Link from "next/link";
import { Star, Download } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { listRecruiterEvents, resolveEvent } from "@/lib/events";
import { queryPipeline } from "@/lib/pipeline";
import { Container, PageHeader } from "@/components/app-shell";
import { Badge, Card, EmptyState, LinkButton, Avatar } from "@/components/ui";
import { CodeDisplay } from "@/components/code-field";
import { STATUS_META } from "@/lib/status";
import { relativeTime } from "@/lib/utils";

export const metadata = { title: "Favourites" };
export const dynamic = "force-dynamic";

export default async function FavoritesPage({
  searchParams,
}: {
  searchParams: Promise<{ event?: string }>;
}) {
  const session = await requireRole("RECRUITER");
  const { event } = await searchParams;

  const events = await listRecruiterEvents(session.pid!);
  const active = resolveEvent(events, event);

  const { rows, total } = await queryPipeline({
    recruiterId: session.pid!,
    eventId: active?.id,
    favoritesOnly: true,
    perPage: 100,
  });

  return (
    <Container>
      <PageHeader
        eyebrow={active?.name ?? "All fairs"}
        title="Favourites"
        description="The candidates you starred at the booth, ready to hand to your hiring team."
        actions={
          total > 0 ? (
            <LinkButton
              href={`/api/reports/recruiter-pipeline?favorites=1${active ? `&event=${active.id}` : ""}`}
              variant="secondary"
              size="sm"
              prefetch={false}
            >
              <Download size={14} />
              Export CSV
            </LinkButton>
          ) : null
        }
      />

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Star size={20} />}
            title="No favourites yet"
            body="Star a candidate on their profile and they'll be waiting here when the fair ends."
            action={<LinkButton href="/recruiter">Find a candidate</LinkButton>}
          />
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((r) => (
            <Link
              key={r.interactionId}
              href={`/recruiter/candidate/${r.code}?event=${r.eventId}`}
              className="group rounded-[var(--radius-lg)] border border-[var(--color-line)] bg-[var(--color-surface)] p-5 shadow-[var(--shadow-card)] transition-[border-color,box-shadow] hover:border-[var(--color-signal-line)] hover:shadow-[var(--shadow-raised)]"
            >
              <div className="flex items-start gap-3">
                <Avatar name={`${r.firstName} ${r.lastName}`} size={42} tone="signal" />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium truncate group-hover:text-[var(--color-brand)] transition-colors">
                    {r.firstName} {r.lastName}
                  </p>
                  <p className="text-[12.5px] text-[var(--color-muted)] truncate">
                    {r.program ?? "Programme not set"}
                  </p>
                </div>
                <Star size={16} className="shrink-0 text-[var(--color-signal)] fill-[var(--color-signal)]" />
              </div>

              <div className="mt-4 flex items-center justify-between gap-2">
                <CodeDisplay code={r.code} size="sm" />
                <Badge tone={STATUS_META[r.status].tone}>{STATUS_META[r.status].label}</Badge>
              </div>

              <div className="mt-3.5 flex items-center justify-between text-[11.5px] text-[var(--color-faint)]">
                <span>{relativeTime(r.lastInteractionAt)}</span>
                {r.noteCount > 0 && (
                  <span className="numeric">
                    {r.noteCount} note{r.noteCount === 1 ? "" : "s"}
                  </span>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </Container>
  );
}
