import Link from "next/link";
import { Star, Users, Download, StickyNote } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { listRecruiterEvents, resolveEvent } from "@/lib/events";
import { queryPipeline, pipelinePrograms } from "@/lib/pipeline";
import { Container, PageHeader } from "@/components/app-shell";
import { Badge, Card, EmptyState, LinkButton, Table, Td, Th, Tr, Avatar } from "@/components/ui";
import { STATUS_META, STATUS_ORDER } from "@/lib/status";
import { interactionStatusEnum, type InteractionStatus } from "@/db/schema";
import { relativeTime } from "@/lib/utils";
import { PipelineFilters } from "./filters";

export const metadata = { title: "Candidate pipeline" };
export const dynamic = "force-dynamic";

export default async function PipelinePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const session = await requireRole("RECRUITER");
  const sp = await searchParams;

  const events = await listRecruiterEvents(session.pid!);
  const active = resolveEvent(events, sp.event);

  const status = interactionStatusEnum.enumValues.includes(sp.status as InteractionStatus)
    ? (sp.status as InteractionStatus)
    : undefined;

  const page = Number(sp.page ?? 1) || 1;

  const [result, programs] = await Promise.all([
    queryPipeline({
      recruiterId: session.pid!,
      eventId: active?.id,
      q: sp.q?.trim() || undefined,
      status,
      favoritesOnly: sp.favorites === "1",
      program: sp.program || undefined,
      skill: sp.skill?.trim() || undefined,
      page,
    }),
    pipelinePrograms(session.pid!, active?.id),
  ]);

  const exportHref = `/api/reports/recruiter-pipeline?${new URLSearchParams({
    ...(active ? { event: active.id } : {}),
    ...(sp.q ? { q: sp.q } : {}),
    ...(status ? { status } : {}),
    ...(sp.favorites === "1" ? { favorites: "1" } : {}),
    ...(sp.program ? { program: sp.program } : {}),
    ...(sp.skill ? { skill: sp.skill } : {}),
  })}`;

  const hasFilters = Boolean(sp.q || sp.status || sp.favorites || sp.program || sp.skill);

  return (
    <Container>
      <PageHeader
        eyebrow={active?.name ?? "All fairs"}
        title="Candidate pipeline"
        description="Every candidate your account has opened, with the stage you assigned them."
        actions={
          result.total > 0 ? (
            <LinkButton href={exportHref} variant="secondary" size="sm" prefetch={false}>
              <Download size={14} />
              Export CSV
            </LinkButton>
          ) : null
        }
      />

      <PipelineFilters
        events={events.map((e) => ({ id: e.id, name: e.name }))}
        programs={programs}
        statuses={STATUS_ORDER.map((s) => ({ value: s, label: STATUS_META[s].label }))}
        current={{
          event: active?.id ?? "",
          q: sp.q ?? "",
          status: status ?? "",
          favorites: sp.favorites === "1",
          program: sp.program ?? "",
          skill: sp.skill ?? "",
        }}
      />

      <Card className="mt-5 overflow-hidden">
        {result.rows.length === 0 ? (
          <EmptyState
            icon={<Users size={20} />}
            title={hasFilters ? "No candidates match those filters" : "No candidates yet"}
            body={
              hasFilters
                ? "Try widening the search, or clear the filters to see everyone you've met."
                : "Candidates you look up during the fair land here automatically, with their stage and your notes."
            }
            action={
              hasFilters ? (
                <LinkButton href="/recruiter/pipeline" variant="secondary">
                  Clear filters
                </LinkButton>
              ) : (
                <LinkButton href="/recruiter">Find a candidate</LinkButton>
              )
            }
          />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Candidate</Th>
                  <Th>Code</Th>
                  <Th>Programme</Th>
                  <Th>Stage</Th>
                  <Th align="center">Notes</Th>
                  <Th align="right">Last opened</Th>
                </tr>
              </thead>
              <tbody>
                {result.rows.map((r) => (
                  <Tr key={r.interactionId}>
                    <Td>
                      <Link
                        href={`/recruiter/candidate/${r.code}?event=${r.eventId}`}
                        className="flex items-center gap-3 group"
                      >
                        <Avatar name={`${r.firstName} ${r.lastName}`} size={32} />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5">
                            <span className="font-medium group-hover:text-[var(--color-brand)] transition-colors truncate">
                              {r.firstName} {r.lastName}
                            </span>
                            {r.isFavorite && (
                              <Star
                                size={13}
                                className="shrink-0 text-[var(--color-signal)] fill-[var(--color-signal)]"
                              />
                            )}
                          </span>
                          <span className="block text-[12px] text-[var(--color-muted)] truncate">
                            {r.email}
                          </span>
                        </span>
                      </Link>
                    </Td>
                    <Td>
                      <span className="numeric text-[13px] tracking-[0.08em]">{r.code}</span>
                    </Td>
                    <Td>
                      <span className="text-[13px] text-[var(--color-ink-soft)]">
                        {r.program ?? "—"}
                      </span>
                      {r.graduationYear && (
                        <span className="block text-[12px] text-[var(--color-faint)] numeric">
                          Class of {r.graduationYear}
                        </span>
                      )}
                    </Td>
                    <Td>
                      <Badge tone={STATUS_META[r.status].tone}>{STATUS_META[r.status].label}</Badge>
                    </Td>
                    <Td align="center">
                      {r.noteCount > 0 ? (
                        <span className="inline-flex items-center gap-1 text-[12.5px] text-[var(--color-muted)]">
                          <StickyNote size={13} />
                          <span className="numeric">{r.noteCount}</span>
                        </span>
                      ) : (
                        <span className="text-[var(--color-faint)]">—</span>
                      )}
                    </Td>
                    <Td align="right">
                      <span className="text-[12.5px] text-[var(--color-muted)]">
                        {relativeTime(r.lastInteractionAt)}
                      </span>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>

            <div className="flex items-center justify-between gap-4 px-5 py-3.5">
              <p className="text-[12.5px] text-[var(--color-muted)]">
                Showing{" "}
                <span className="numeric">
                  {(result.page - 1) * result.perPage + 1}–
                  {Math.min(result.page * result.perPage, result.total)}
                </span>{" "}
                of <span className="numeric">{result.total}</span>
              </p>
              {result.pageCount > 1 && (
                <div className="flex gap-2">
                  {result.page > 1 && (
                    <LinkButton
                      href={`?${new URLSearchParams({ ...(sp as Record<string, string>), page: String(result.page - 1) })}`}
                      variant="secondary"
                      size="sm"
                    >
                      Previous
                    </LinkButton>
                  )}
                  {result.page < result.pageCount && (
                    <LinkButton
                      href={`?${new URLSearchParams({ ...(sp as Record<string, string>), page: String(result.page + 1) })}`}
                      variant="secondary"
                      size="sm"
                    >
                      Next
                    </LinkButton>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </Card>
    </Container>
  );
}
