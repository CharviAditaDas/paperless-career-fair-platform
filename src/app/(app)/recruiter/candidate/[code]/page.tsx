import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  Globe,
  Link2,
  Code2,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
  Briefcase,
  FolderGit2,
  BadgeCheck,
  ExternalLink,
} from "lucide-react";
import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { db } from "@/db";
import { candidateInteractions, recruiterNotes, studentProfiles } from "@/db/schema";
import { listRecruiterEvents } from "@/lib/events";
import { loadCandidateForRecruiter } from "@/lib/candidate-lookup";
import { normaliseCode, isValidCodeFormat } from "@/lib/code-format";
import { Container } from "@/components/app-shell";
import { Badge, Card, CardHeader, Divider, EmptyState, LinkButton, Avatar } from "@/components/ui";
import { CodeDisplay } from "@/components/code-field";
import { CandidateActions } from "./actions-panel";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return { title: `Candidate ${normaliseCode(code)}` };
}

function LinkRow({
  icon,
  href,
  label,
}: {
  icon: React.ReactNode;
  href: string;
  label: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-2.5 text-[13px] text-[var(--color-ink-soft)] hover:text-[var(--color-brand)] transition-colors group"
    >
      <span className="text-[var(--color-muted)] shrink-0">{icon}</span>
      <span className="truncate">{label}</span>
      <ExternalLink size={12} className="opacity-0 group-hover:opacity-60 transition-opacity shrink-0" />
    </a>
  );
}

export default async function CandidatePage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ event?: string }>;
}) {
  const session = await requireRole("RECRUITER");
  const { code: rawCode } = await params;
  const { event: requestedEvent } = await searchParams;

  const code = normaliseCode(decodeURIComponent(rawCode));
  if (!isValidCodeFormat(code)) notFound();

  const events = await listRecruiterEvents(session.pid!);
  if (events.length === 0) notFound();

  // Access is granted by the existence of an interaction row, which is only
  // created through the authorized lookup path. Deep-linking a code the
  // recruiter never looked up resolves to nothing.
  const [profile] = await db
    .select({ id: studentProfiles.id })
    .from(studentProfiles)
    .where(and(eq(studentProfiles.candidateCode, code), isNull(studentProfiles.deletedAt)))
    .limit(1);

  if (!profile) notFound();

  // Prefer the fair named in the URL; otherwise fall back to the most recent
  // interaction this recruiter has with the candidate. Without the fallback, a
  // recruiter who met someone at a fair that has since closed would get a 404
  // when the default event moved on to the next one.
  const candidateInteractionsForRecruiter = await db
    .select()
    .from(candidateInteractions)
    .where(
      and(
        eq(candidateInteractions.studentId, profile.id),
        eq(candidateInteractions.recruiterId, session.pid!),
      ),
    )
    .orderBy(desc(candidateInteractions.lastInteractionAt));

  const interaction =
    (requestedEvent
      ? candidateInteractionsForRecruiter.find((i) => i.eventId === requestedEvent)
      : undefined) ?? candidateInteractionsForRecruiter[0];

  if (!interaction) notFound();

  const active = events.find((e) => e.id === interaction.eventId);
  if (!active) notFound();

  const candidate = await loadCandidateForRecruiter(profile.id);
  if (!candidate) notFound();

  const notes = await db
    .select()
    .from(recruiterNotes)
    .where(
      and(
        eq(recruiterNotes.interactionId, interaction.id),
        isNull(recruiterNotes.deletedAt),
      ),
    )
    .orderBy(desc(recruiterNotes.createdAt));

  const name = `${candidate.firstName} ${candidate.lastName}`;
  const technical = candidate.skills.filter((s) => s.category === "TECHNICAL");
  const other = candidate.skills.filter((s) => s.category !== "TECHNICAL");

  const experiences = [...candidate.experiences].sort(
    (a, b) => +new Date(b.startDate) - +new Date(a.startDate),
  );

  return (
    <Container>
      <Link
        href="/recruiter"
        className="inline-flex items-center gap-1.5 text-[13px] text-[var(--color-muted)] hover:text-[var(--color-ink)] mb-5"
      >
        <ArrowLeft size={14} />
        Find another candidate
      </Link>

      {/* Identity header */}
      <Card className="overflow-hidden animate-rise">
        <div className="px-5 sm:px-7 py-6 flex flex-col sm:flex-row gap-5 sm:items-start">
          <Avatar name={name} size={60} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <h1 className="text-[24px] font-semibold tracking-[-0.03em] leading-tight">{name}</h1>
              {candidate.openToRelocate && <Badge tone="info">Open to relocating</Badge>}
            </div>
            {candidate.headline && (
              <p className="mt-1.5 text-[14px] text-[var(--color-ink-soft)]">{candidate.headline}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-[var(--color-muted)]">
              {candidate.program && (
                <span className="flex items-center gap-1.5">
                  <GraduationCap size={14} />
                  {candidate.program}
                  {candidate.graduationYear ? ` · Class of ${candidate.graduationYear}` : ""}
                </span>
              )}
              {candidate.location && (
                <span className="flex items-center gap-1.5">
                  <MapPin size={14} />
                  {candidate.location}
                </span>
              )}
              {candidate.cgpa != null && (
                <span className="numeric">CGPA {candidate.cgpa.toFixed(2)}</span>
              )}
            </div>
          </div>
          <div className="shrink-0">
            <p className="eyebrow mb-2">Candidate code</p>
            <CodeDisplay code={candidate.candidateCode} size="sm" />
          </div>
        </div>
      </Card>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_336px]">
        {/* Main column */}
        <div className="space-y-5 min-w-0">
          {candidate.summary && (
            <Card>
              <CardHeader title="Professional summary" />
              <p className="px-5 py-4 text-[14px] leading-relaxed text-[var(--color-ink-soft)] whitespace-pre-line">
                {candidate.summary}
              </p>
            </Card>
          )}

          {candidate.skills.length > 0 && (
            <Card>
              <CardHeader title="Skills" description={`${candidate.skills.length} listed`} />
              <div className="px-5 py-4 space-y-4">
                {technical.length > 0 && (
                  <div>
                    <p className="eyebrow mb-2.5">Technical</p>
                    <div className="flex flex-wrap gap-1.5">
                      {technical.map((s) => (
                        <Badge key={s.name} tone="brand">
                          {s.name}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
                {other.length > 0 && (
                  <div>
                    <p className="eyebrow mb-2.5">Business &amp; other</p>
                    <div className="flex flex-wrap gap-1.5">
                      {other.map((s) => (
                        <Badge key={s.name}>{s.name}</Badge>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Card>
          )}

          {experiences.length > 0 && (
            <Card>
              <CardHeader title="Experience" />
              <ul className="px-5 py-4 space-y-5">
                {experiences.map((e) => (
                  <li key={e.id} className="flex gap-3.5">
                    <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-[var(--color-sunken)] text-[var(--color-muted)]">
                      <Briefcase size={15} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium">{e.title}</p>
                      <p className="text-[13px] text-[var(--color-ink-soft)]">
                        {e.organisation}
                        {e.location ? ` · ${e.location}` : ""}
                      </p>
                      <p className="mt-0.5 text-[12px] text-[var(--color-faint)]">
                        {formatDate(e.startDate)} —{" "}
                        {e.isCurrent ? "Present" : formatDate(e.endDate)}
                      </p>
                      {e.description && (
                        <p className="mt-2 text-[13px] leading-relaxed text-[var(--color-muted)]">
                          {e.description}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {candidate.projects.length > 0 && (
            <Card>
              <CardHeader title="Projects" />
              <ul className="px-5 py-4 space-y-5">
                {candidate.projects.map((p) => (
                  <li key={p.id} className="flex gap-3.5">
                    <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-[var(--color-sunken)] text-[var(--color-muted)]">
                      <FolderGit2 size={15} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-[14px] font-medium">{p.title}</p>
                        {p.link && (
                          <a
                            href={p.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[12px] text-[var(--color-brand)] hover:underline underline-offset-4 inline-flex items-center gap-1"
                          >
                            Open <ExternalLink size={11} />
                          </a>
                        )}
                      </div>
                      <p className="mt-1 text-[13px] leading-relaxed text-[var(--color-muted)]">
                        {p.description}
                      </p>
                      {p.technologies.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {p.technologies.map((t) => (
                            <span
                              key={t}
                              className="font-mono text-[11px] px-1.5 py-0.5 rounded-[var(--radius-xs)] bg-[var(--color-sunken)] text-[var(--color-ink-soft)]"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {candidate.educations.length > 0 && (
            <Card>
              <CardHeader title="Education" />
              <ul className="px-5 py-4 space-y-4">
                {candidate.educations.map((ed) => (
                  <li key={ed.id} className="flex gap-3.5">
                    <span className="mt-1 grid h-8 w-8 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-[var(--color-sunken)] text-[var(--color-muted)]">
                      <GraduationCap size={15} />
                    </span>
                    <div>
                      <p className="text-[14px] font-medium">{ed.degree}</p>
                      <p className="text-[13px] text-[var(--color-ink-soft)]">{ed.institution}</p>
                      <p className="mt-0.5 text-[12px] text-[var(--color-faint)] numeric">
                        {ed.startYear}–{ed.endYear ?? "present"}
                        {ed.grade ? ` · ${ed.grade}` : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {candidate.certifications.length > 0 && (
            <Card>
              <CardHeader title="Certifications" />
              <ul className="px-5 py-4 space-y-3">
                {candidate.certifications.map((c) => (
                  <li key={c.id} className="flex items-start gap-3">
                    <BadgeCheck size={16} className="mt-[2px] shrink-0 text-[var(--color-positive)]" />
                    <div>
                      <p className="text-[13.5px] font-medium">{c.name}</p>
                      <p className="text-[12.5px] text-[var(--color-muted)]">
                        {c.issuer}
                        {c.issuedOn ? ` · ${formatDate(c.issuedOn)}` : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        {/* Sticky action rail */}
        <div className="space-y-5 lg:sticky lg:top-[76px] lg:self-start">
          <CandidateActions
            interactionId={interaction.id}
            initialStatus={interaction.status}
            initialFavorite={interaction.isFavorite}
            initialNotes={notes.map((n) => ({
              id: n.id,
              body: n.body,
              createdAt: n.createdAt.toISOString(),
            }))}
            candidateName={candidate.firstName}
          />

          <Card>
            <CardHeader title="Résumé" />
            <div className="px-5 py-4">
              {candidate.resume ? (
                <LinkButton
                  href={`/api/resumes/${candidate.resume.id}`}
                  target="_blank"
                  variant="secondary"
                  className="w-full"
                >
                  <FileText size={15} />
                  Open résumé
                </LinkButton>
              ) : (
                <p className="text-[13px] text-[var(--color-muted)]">
                  This candidate hasn&rsquo;t uploaded a résumé yet.
                </p>
              )}
            </div>
          </Card>

          <Card>
            <CardHeader title="Contact &amp; links" />
            <div className="px-5 py-4 space-y-2.5">
              <LinkRow icon={<Mail size={14} />} href={`mailto:${candidate.email}`} label={candidate.email} />
              {candidate.phone && (
                <LinkRow icon={<Phone size={14} />} href={`tel:${candidate.phone}`} label={candidate.phone} />
              )}
              {candidate.linkedinUrl && (
                <LinkRow icon={<Link2 size={14} />} href={candidate.linkedinUrl} label="LinkedIn" />
              )}
              {candidate.githubUrl && (
                <LinkRow icon={<Code2 size={14} />} href={candidate.githubUrl} label="GitHub" />
              )}
              {candidate.portfolioUrl && (
                <LinkRow icon={<Globe size={14} />} href={candidate.portfolioUrl} label="Portfolio" />
              )}
              <Divider className="!mt-4" />
              <p className="text-[11.5px] leading-relaxed text-[var(--color-faint)]">
                Contact details are shared because this candidate registered for {active.name}.
              </p>
            </div>
          </Card>
        </div>
      </div>
    </Container>
  );
}
