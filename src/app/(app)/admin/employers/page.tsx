import { Building2, Download, Globe, MapPin } from "lucide-react";
import { asc, isNull, sql } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { db } from "@/db";
import { employers } from "@/db/schema";
import { Container, PageHeader } from "@/components/app-shell";
import { Badge, Card, EmptyState, LinkButton, Avatar } from "@/components/ui";

export const metadata = { title: "Employer management" };
export const dynamic = "force-dynamic";

export default async function EmployersPage() {
  await requireRole("ADMIN", "COORDINATOR");

  const rows = await db
    .select({
      id: employers.id,
      name: employers.name,
      industry: employers.industry,
      website: employers.website,
      headquarters: employers.headquarters,
      companySize: employers.companySize,
      contactEmail: employers.contactEmail,
      recruiters: sql<number>`(select count(*)::int from recruiter_profiles rp where rp.employer_id = ${employers.id})`,
      fairs: sql<number>`(select count(*)::int from employer_events ee where ee.employer_id = ${employers.id})`,
      candidates: sql<number>`(select count(distinct x.student_id)::int from candidate_interactions x where x.employer_id = ${employers.id})`,
    })
    .from(employers)
    .where(isNull(employers.deletedAt))
    .orderBy(asc(employers.name));

  return (
    <Container>
      <PageHeader
        eyebrow="Directory"
        title="Employer management"
        description="Companies are separate from the individual recruiters who work for them — one record per employer, however many recruiters attend."
        actions={
          <LinkButton href="/api/reports/employers" variant="secondary" size="sm" prefetch={false}>
            <Download size={14} />
            Export CSV
          </LinkButton>
        }
      />

      {rows.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Building2 size={20} />}
            title="No employers yet"
            body="Employer records are created when Career Services onboards a company and its recruiters."
          />
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {rows.map((e) => (
            <Card key={e.id} className="p-5">
              <div className="flex items-start gap-3">
                <Avatar name={e.name} size={40} tone="neutral" />
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold tracking-[-0.01em] truncate">{e.name}</p>
                  <p className="text-[12.5px] text-[var(--color-muted)] truncate">{e.industry}</p>
                </div>
              </div>

              <dl className="mt-4 space-y-1.5 text-[12.5px] text-[var(--color-muted)]">
                {e.headquarters && (
                  <div className="flex items-center gap-2">
                    <MapPin size={13} className="shrink-0" />
                    <dd className="truncate">{e.headquarters}</dd>
                  </div>
                )}
                {e.website && (
                  <div className="flex items-center gap-2">
                    <Globe size={13} className="shrink-0" />
                    <dd className="truncate">{e.website.replace(/^https?:\/\//, "")}</dd>
                  </div>
                )}
              </dl>

              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-[var(--color-line)] pt-3.5">
                {[
                  ["Recruiters", e.recruiters],
                  ["Fairs", e.fairs],
                  ["Candidates", e.candidates],
                ].map(([label, value]) => (
                  <div key={label as string}>
                    <p className="eyebrow">{label as string}</p>
                    <p className="numeric mt-0.5 text-[16px] font-semibold">{value as number}</p>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}
    </Container>
  );
}
