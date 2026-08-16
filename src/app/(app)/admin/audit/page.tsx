import { ShieldCheck } from "lucide-react";
import { desc } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { db } from "@/db";
import { auditLogs } from "@/db/schema";
import { Container, PageHeader } from "@/components/app-shell";
import { Badge, Card, EmptyState, Table, Td, Th, Tr } from "@/components/ui";
import { formatDateTime } from "@/lib/utils";

export const metadata = { title: "Audit trail" };
export const dynamic = "force-dynamic";

const TONE: Record<string, "neutral" | "brand" | "signal" | "critical" | "positive"> = {
  "user.signed_in": "neutral",
  "user.signed_out": "neutral",
  "user.registered": "positive",
  "candidate.accessed": "brand",
  "candidate.lookup_failed": "critical",
  "interaction.created": "brand",
  "interaction.status_changed": "signal",
  "note.created": "signal",
  "resume.uploaded": "positive",
  "event.published": "positive",
};

export default async function AuditPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireRole("ADMIN", "COORDINATOR");
  const { page: pageRaw } = await searchParams;
  const page = Math.max(Number(pageRaw ?? 1) || 1, 1);
  const perPage = 50;

  const rows = await db
    .select()
    .from(auditLogs)
    .orderBy(desc(auditLogs.createdAt))
    .limit(perPage)
    .offset((page - 1) * perPage);

  return (
    <Container>
      <PageHeader
        eyebrow="Governance"
        title="Audit trail"
        description="Who did what, and when. Summaries only — the trail never stores a second copy of candidate data."
      />

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck size={20} />}
            title="No activity recorded yet"
            body="Sign-ins, profile edits, candidate lookups and administrative changes all appear here."
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>When</Th>
                <Th>Actor</Th>
                <Th>Action</Th>
                <Th>Entity</Th>
                <Th>Detail</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <Tr key={r.id}>
                  <Td>
                    <span className="text-[12.5px] text-[var(--color-muted)] whitespace-nowrap">
                      {formatDateTime(r.createdAt)}
                    </span>
                  </Td>
                  <Td>
                    <span className="text-[13px]">{r.actorEmail ?? "System"}</span>
                  </Td>
                  <Td>
                    <Badge tone={TONE[r.action] ?? "neutral"}>{r.action}</Badge>
                  </Td>
                  <Td>
                    <span className="font-mono text-[12px] text-[var(--color-muted)]">
                      {r.entityType}
                    </span>
                  </Td>
                  <Td>
                    <span className="text-[12.5px] text-[var(--color-ink-soft)]">
                      {r.summary ?? "—"}
                    </span>
                  </Td>
                </Tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </Container>
  );
}
