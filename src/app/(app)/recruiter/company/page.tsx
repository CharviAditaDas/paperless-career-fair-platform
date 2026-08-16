import { eq, and, sql, desc } from "drizzle-orm";
import { Building2, Globe, Mail, MapPin, Users, Phone } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { db } from "@/db";
import {
  candidateInteractions,
  careerEvents,
  employerEvents,
  employers,
  recruiterProfiles,
  users,
} from "@/db/schema";
import { Container, PageHeader } from "@/components/app-shell";
import { Card, CardHeader, Badge, Stat, Divider, Avatar } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Employer profile" };
export const dynamic = "force-dynamic";

export default async function CompanyPage() {
  const session = await requireRole("RECRUITER");

  const [employer] = await db.select().from(employers).where(eq(employers.id, session.eid!)).limit(1);
  if (!employer) {
    return (
      <Container>
        <PageHeader title="Employer profile" description="No company is linked to this account yet." />
      </Container>
    );
  }

  const [team, fairs, stats] = await Promise.all([
    db
      .select({
        id: recruiterProfiles.id,
        title: recruiterProfiles.title,
        isPrimary: recruiterProfiles.isPrimary,
        firstName: users.firstName,
        lastName: users.lastName,
        email: users.email,
      })
      .from(recruiterProfiles)
      .innerJoin(users, eq(recruiterProfiles.userId, users.id))
      .where(eq(recruiterProfiles.employerId, employer.id))
      .orderBy(desc(recruiterProfiles.isPrimary)),
    db
      .select({
        id: careerEvents.id,
        name: careerEvents.name,
        startsAt: careerEvents.startsAt,
        venue: careerEvents.venue,
        status: careerEvents.status,
        boothNumber: employerEvents.boothNumber,
      })
      .from(employerEvents)
      .innerJoin(careerEvents, eq(employerEvents.eventId, careerEvents.id))
      .where(eq(employerEvents.employerId, employer.id))
      .orderBy(desc(careerEvents.startsAt)),
    db
      .select({
        met: sql<number>`count(distinct ${candidateInteractions.studentId})::int`,
        favorites: sql<number>`count(*) filter (where ${candidateInteractions.isFavorite})::int`,
        shortlisted: sql<number>`count(*) filter (where ${candidateInteractions.status} in ('SHORTLISTED','INTERVIEW','OFFER','HIRED'))::int`,
      })
      .from(candidateInteractions)
      .where(eq(candidateInteractions.employerId, employer.id)),
  ]);

  const s = stats[0] ?? { met: 0, favorites: 0, shortlisted: 0 };

  return (
    <Container>
      <PageHeader eyebrow="Company" title={employer.name} description={employer.description ?? undefined} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-5">
          <Card>
            <div className="grid grid-cols-3 divide-x divide-[var(--color-line)]">
              <Stat label="Candidates met" value={s.met} tone="brand" />
              <Stat label="Favourited" value={s.favorites} tone="signal" />
              <Stat label="In shortlist or beyond" value={s.shortlisted} />
            </div>
          </Card>

          <Card>
            <CardHeader title="Career fairs" description={`${fairs.length} attended or scheduled`} />
            {fairs.length === 0 ? (
              <p className="px-5 py-6 text-[13px] text-[var(--color-muted)]">
                Career Services hasn&rsquo;t added your company to a fair yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--color-line)]">
                {fairs.map((f) => (
                  <li key={f.id} className="px-5 py-4 flex items-center gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="text-[14px] font-medium truncate">{f.name}</p>
                      <p className="text-[12.5px] text-[var(--color-muted)]">
                        {formatDate(f.startsAt)} · {f.venue}
                      </p>
                    </div>
                    {f.boothNumber && (
                      <span className="numeric text-[12px] px-2 py-1 rounded-[var(--radius-xs)] bg-[var(--color-sunken)] text-[var(--color-ink-soft)]">
                        Booth {f.boothNumber}
                      </span>
                    )}
                    <Badge tone={f.status === "PUBLISHED" ? "positive" : "neutral"}>
                      {f.status === "PUBLISHED" ? "Confirmed" : "Draft"}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Recruiting team" description={`${team.length} on this account`} />
            <ul className="divide-y divide-[var(--color-line)]">
              {team.map((t) => (
                <li key={t.id} className="px-5 py-3.5 flex items-center gap-3">
                  <Avatar name={`${t.firstName} ${t.lastName}`} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] font-medium truncate">
                      {t.firstName} {t.lastName}
                    </p>
                    <p className="text-[12px] text-[var(--color-muted)] truncate">
                      {t.title ?? "Recruiter"} · {t.email}
                    </p>
                  </div>
                  {t.isPrimary && <Badge tone="brand">Primary contact</Badge>}
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader title="Company details" />
          <dl className="px-5 py-4 space-y-3.5 text-[13px]">
            {[
              [<Building2 key="i" size={14} />, "Industry", employer.industry],
              [<MapPin key="i" size={14} />, "Headquarters", employer.headquarters],
              [<Users key="i" size={14} />, "Company size", employer.companySize],
              [<Globe key="i" size={14} />, "Website", employer.website],
              [<Mail key="i" size={14} />, "Contact email", employer.contactEmail],
              [<Phone key="i" size={14} />, "Contact phone", employer.contactPhone],
            ]
              .filter(([, , v]) => Boolean(v))
              .map(([icon, label, value]) => (
                <div key={label as string} className="flex gap-3">
                  <span className="mt-[2px] text-[var(--color-faint)] shrink-0">{icon}</span>
                  <div className="min-w-0">
                    <dt className="eyebrow">{label as string}</dt>
                    <dd className="mt-0.5 text-[var(--color-ink-soft)] break-words">
                      {value as string}
                    </dd>
                  </div>
                </div>
              ))}
          </dl>
          <Divider />
          <p className="px-5 py-3.5 text-[11.5px] leading-relaxed text-[var(--color-faint)]">
            Company details are maintained by the Career Services Division. Contact them to request
            a change.
          </p>
        </Card>
      </div>
    </Container>
  );
}
