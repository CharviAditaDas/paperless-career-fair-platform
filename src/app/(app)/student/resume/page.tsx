import { desc, eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { db } from "@/db";
import { resumes } from "@/db/schema";
import { Container, PageHeader } from "@/components/app-shell";
import { Card, CardHeader, Badge, LinkButton } from "@/components/ui";
import { ResumeUploader } from "./uploader";
import { formatDateTime } from "@/lib/utils";
import { FileText } from "lucide-react";

export const metadata = { title: "Résumé" };
export const dynamic = "force-dynamic";

export default async function ResumePage() {
  const session = await requireRole("STUDENT");

  const files = await db
    .select({
      id: resumes.id,
      filename: resumes.filename,
      sizeBytes: resumes.sizeBytes,
      isCurrent: resumes.isCurrent,
      uploadedAt: resumes.uploadedAt,
    })
    .from(resumes)
    .where(eq(resumes.studentId, session.pid!))
    .orderBy(desc(resumes.uploadedAt))
    .limit(10);

  const current = files.find((f) => f.isCurrent);

  return (
    <Container>
      <PageHeader
        eyebrow="Résumé"
        title="One résumé, always current"
        description="Recruiters open this file straight from your profile. Upload a new version any time — the old one stops being served immediately."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <ResumeUploader hasExisting={Boolean(current)} />

        <Card className="h-fit">
          <CardHeader
            title="Current file"
            action={current ? <Badge tone="positive">Live</Badge> : <Badge>None</Badge>}
          />
          {current ? (
            <div className="px-5 py-5">
              <div className="flex items-start gap-3.5">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-[var(--radius-sm)] bg-[var(--color-critical-soft)] text-[var(--color-critical)]">
                  <FileText size={19} />
                </span>
                <div className="min-w-0">
                  <p className="text-[14px] font-medium truncate">{current.filename}</p>
                  <p className="text-[12.5px] text-[var(--color-muted)] numeric">
                    {Math.round(current.sizeBytes / 1024)} KB · {formatDateTime(current.uploadedAt)}
                  </p>
                </div>
              </div>
              <LinkButton
                href={`/api/resumes/${current.id}`}
                target="_blank"
                variant="secondary"
                className="mt-4 w-full"
                prefetch={false}
              >
                Preview as a recruiter sees it
              </LinkButton>
            </div>
          ) : (
            <p className="px-5 py-6 text-[13px] text-[var(--color-muted)]">
              No résumé uploaded yet. Recruiters will see your profile without an attached file.
            </p>
          )}

          {files.length > 1 && (
            <>
              <div className="px-5 pb-2">
                <p className="eyebrow">Previous uploads</p>
              </div>
              <ul className="divide-y divide-[var(--color-line)] border-t border-[var(--color-line)]">
                {files
                  .filter((f) => !f.isCurrent)
                  .map((f) => (
                    <li key={f.id} className="px-5 py-3 flex items-center gap-3">
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] truncate text-[var(--color-ink-soft)]">
                          {f.filename}
                        </span>
                        <span className="block text-[11.5px] text-[var(--color-faint)]">
                          {formatDateTime(f.uploadedAt)}
                        </span>
                      </span>
                      <Badge>Replaced</Badge>
                    </li>
                  ))}
              </ul>
            </>
          )}
        </Card>
      </div>
    </Container>
  );
}
