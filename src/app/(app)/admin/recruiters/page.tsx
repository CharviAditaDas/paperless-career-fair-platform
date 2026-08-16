import { UserRound } from "lucide-react";
import { asc, eq, isNull, sql } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { db } from "@/db";
import { employers, recruiterProfiles, users } from "@/db/schema";
import { Container, PageHeader } from "@/components/app-shell";
import { Badge, Card, EmptyState, Table, Td, Th, Tr, Avatar } from "@/components/ui";
import { relativeTime } from "@/lib/utils";

export const metadata = { title: "Recruiter accounts" };
export const dynamic = "force-dynamic";

export default async function RecruitersPage() {
  await requireRole("ADMIN", "COORDINATOR");

  const rows = await db
    .select({
      id: recruiterProfiles.id,
      firstName: users.firstName,
      lastName: users.lastName,
      email: users.email,
      isActive: users.isActive,
      lastLoginAt: users.lastLoginAt,
      title: recruiterProfiles.title,
      isPrimary: recruiterProfiles.isPrimary,
      employer: employers.name,
      fairs: sql<number>`(select count(*)::int from recruiter_events re where re.recruiter_id = ${recruiterProfiles.id})`,
      candidates: sql<number>`(select count(distinct x.student_id)::int from candidate_interactions x where x.recruiter_id = ${recruiterProfiles.id})`,
    })
    .from(recruiterProfiles)
    .innerJoin(users, eq(recruiterProfiles.userId, users.id))
    .innerJoin(employers, eq(recruiterProfiles.employerId, employers.id))
    .where(isNull(users.deletedAt))
    .orderBy(asc(employers.name), asc(users.lastName));

  return (
    <Container>
      <PageHeader
        eyebrow="Directory"
        title="Recruiter accounts"
        description="Recruiters inherit fair access from their employer's booth assignments."
      />

      <Card className="overflow-hidden">
        {rows.length === 0 ? (
          <EmptyState
            icon={<UserRound size={20} />}
            title="No recruiter accounts yet"
            body="Recruiter accounts are provisioned by Career Services when an employer confirms attendance."
          />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Recruiter</Th>
                <Th>Employer</Th>
                <Th align="center">Fairs</Th>
                <Th align="center">Candidates met</Th>
                <Th align="right">Last signed in</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <Tr key={r.id}>
                  <Td>
                    <div className="flex items-center gap-3">
                      <Avatar name={`${r.firstName} ${r.lastName}`} size={32} tone="neutral" />
                      <div className="min-w-0">
                        <p className="font-medium text-[13.5px] truncate flex items-center gap-1.5">
                          {r.firstName} {r.lastName}
                          {r.isPrimary && <Badge tone="brand">Primary</Badge>}
                        </p>
                        <p className="text-[12px] text-[var(--color-muted)] truncate">
                          {r.title ?? "Recruiter"} · {r.email}
                        </p>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <span className="text-[13px]">{r.employer}</span>
                  </Td>
                  <Td align="center">
                    <span className="numeric text-[13px]">{r.fairs}</span>
                  </Td>
                  <Td align="center">
                    <span className="numeric text-[13px]">{r.candidates}</span>
                  </Td>
                  <Td align="right">
                    <span className="text-[12.5px] text-[var(--color-muted)]">
                      {r.lastLoginAt ? relativeTime(r.lastLoginAt) : "Never"}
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
