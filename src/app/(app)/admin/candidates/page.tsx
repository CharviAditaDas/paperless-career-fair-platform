import { Users, Download } from "lucide-react";
import { and, desc, ilike, isNull, or, sql, type SQL } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { db } from "@/db";
import { studentProfiles, users } from "@/db/schema";
import { Container, PageHeader } from "@/components/app-shell";
import { Badge, Card, EmptyState, LinkButton, Table, Td, Th, Tr, Avatar, Input } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Candidate directory" };
export const dynamic = "force-dynamic";

const PER_PAGE = 25;

export default async function CandidateDirectory({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await requireRole("ADMIN", "COORDINATOR");
  const { q, page: pageRaw } = await searchParams;
  const page = Math.max(Number(pageRaw ?? 1) || 1, 1);

  const clauses: SQL[] = [isNull(studentProfiles.deletedAt)];
  if (q?.trim()) {
    const term = `%${q.trim()}%`;
    const match = or(
      ilike(users.firstName, term),
      ilike(users.lastName, term),
      ilike(users.email, term),
      ilike(studentProfiles.candidateCode, term),
      ilike(studentProfiles.program, term),
    );
    if (match) clauses.push(match);
  }
  const where = and(...clauses);

  const [countRow] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(studentProfiles)
    .innerJoin(users, sql`${users.id} = ${studentProfiles.userId}`)
    .where(where);

  const rows = await db
    .select({
      code: studentProfiles.candidateCode,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
      program: studentProfiles.program,
      graduationYear: studentProfiles.graduationYear,
      createdAt: studentProfiles.createdAt,
      hasResume: sql<boolean>`exists (select 1 from resumes r where r.student_id = ${studentProfiles.id} and r.is_current)`,
      registrations: sql<number>`(select count(*)::int from event_registrations er where er.student_id = ${studentProfiles.id} and er.cancelled_at is null)`,
      interactions: sql<number>`(select count(*)::int from candidate_interactions x where x.student_id = ${studentProfiles.id})`,
    })
    .from(studentProfiles)
    .innerJoin(users, sql`${users.id} = ${studentProfiles.userId}`)
    .where(where)
    .orderBy(desc(studentProfiles.createdAt))
    .limit(PER_PAGE)
    .offset((page - 1) * PER_PAGE);

  const total = countRow?.n ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / PER_PAGE));

  return (
    <Container>
      <PageHeader
        eyebrow="Directory"
        title="Candidate directory"
        description="Every candidate account, their code and how much recruiter attention they've had."
        actions={
          <LinkButton href="/api/reports/candidates" variant="secondary" size="sm" prefetch={false}>
            <Download size={14} />
            Export CSV
          </LinkButton>
        }
      />

      <Card className="p-4 mb-5">
        <form className="flex gap-3">
          <Input
            name="q"
            defaultValue={q ?? ""}
            placeholder="Search by name, email, code or programme"
            className="flex-1"
            aria-label="Search candidates"
          />
          <button
            type="submit"
            className="h-10 px-4 rounded-[var(--radius-sm)] border border-[var(--color-line-strong)] bg-[var(--color-surface)] text-[13px] font-medium hover:bg-[var(--color-sunken)]"
          >
            Search
          </button>
        </form>
      </Card>

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            icon={<Users size={20} />}
            title={q ? "No candidates match that search" : "No candidates registered yet"}
            body={
              q
                ? "Try a shorter search term, or search by candidate code."
                : "Candidate accounts appear here as students register on the platform."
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
                  <Th align="center">Résumé</Th>
                  <Th align="center">Fairs</Th>
                  <Th align="right">Employers met</Th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <Tr key={r.code}>
                    <Td>
                      <div className="flex items-center gap-3">
                        <Avatar name={`${r.firstName} ${r.lastName}`} size={32} />
                        <div className="min-w-0">
                          <p className="font-medium text-[13.5px] truncate">
                            {r.firstName} {r.lastName}
                          </p>
                          <p className="text-[12px] text-[var(--color-muted)] truncate">{r.email}</p>
                        </div>
                      </div>
                    </Td>
                    <Td>
                      <span className="numeric text-[13px] tracking-[0.08em]">{r.code}</span>
                    </Td>
                    <Td>
                      <span className="text-[13px]">{r.program ?? "—"}</span>
                      {r.graduationYear && (
                        <span className="block text-[12px] text-[var(--color-faint)] numeric">
                          Class of {r.graduationYear}
                        </span>
                      )}
                    </Td>
                    <Td align="center">
                      {r.hasResume ? (
                        <Badge tone="positive">Uploaded</Badge>
                      ) : (
                        <Badge tone="caution">Missing</Badge>
                      )}
                    </Td>
                    <Td align="center">
                      <span className="numeric text-[13px]">{r.registrations}</span>
                    </Td>
                    <Td align="right">
                      <span className="numeric text-[13px]">{r.interactions}</span>
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <div className="flex items-center justify-between gap-4 px-5 py-3.5">
              <p className="text-[12.5px] text-[var(--color-muted)] numeric">
                {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, total)} of {total}
              </p>
              {pageCount > 1 && (
                <div className="flex gap-2">
                  {page > 1 && (
                    <LinkButton href={`?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page - 1) })}`} variant="secondary" size="sm">
                      Previous
                    </LinkButton>
                  )}
                  {page < pageCount && (
                    <LinkButton href={`?${new URLSearchParams({ ...(q ? { q } : {}), page: String(page + 1) })}`} variant="secondary" size="sm">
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
