import { eq } from "drizzle-orm";
import { requireRole } from "@/lib/auth";
import { db } from "@/db";
import { studentProfiles } from "@/db/schema";
import { Container, PageHeader } from "@/components/app-shell";
import { CodeDisplay } from "@/components/code-field";
import { ProfileEditor } from "./editor";

export const metadata = { title: "Candidate profile" };
export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const session = await requireRole("STUDENT");

  const profile = await db.query.studentProfiles.findFirst({
    where: eq(studentProfiles.id, session.pid!),
    with: {
      user: true,
      skills: { with: { skill: true } },
      educations: true,
      experiences: true,
      projects: true,
      certifications: true,
    },
  });
  if (!profile) throw new Error("Candidate profile missing for this account.");

  return (
    <Container>
      <PageHeader
        eyebrow="Candidate profile"
        title="What recruiters see"
        description="This is the profile that opens when a recruiter enters your code. Fill in what matters — nothing here is shown to other candidates."
        actions={
          <div className="hidden sm:block text-right">
            <p className="eyebrow mb-1.5">Your code</p>
            <CodeDisplay code={profile.candidateCode} size="sm" />
          </div>
        }
      />

      <ProfileEditor
        initial={{
          firstName: profile.user.firstName,
          lastName: profile.user.lastName,
          email: profile.user.email,
          headline: profile.headline ?? "",
          summary: profile.summary ?? "",
          phone: profile.phone ?? "",
          location: profile.location ?? "",
          university: profile.university ?? "",
          degree: profile.degree ?? "",
          program: profile.program ?? "",
          specialization: profile.specialization ?? "",
          graduationYear: profile.graduationYear ? String(profile.graduationYear) : "",
          cgpa: profile.cgpa != null ? String(profile.cgpa) : "",
          linkedinUrl: profile.linkedinUrl ?? "",
          githubUrl: profile.githubUrl ?? "",
          portfolioUrl: profile.portfolioUrl ?? "",
          openToRelocate: profile.openToRelocate,
          skills: profile.skills.map((s) => s.skill.name).join(", "),
        }}
        educations={profile.educations}
        experiences={profile.experiences.map((e) => ({
          ...e,
          startDate: e.startDate.toISOString(),
          endDate: e.endDate?.toISOString() ?? null,
        }))}
        projects={profile.projects}
        certifications={profile.certifications.map((c) => ({
          ...c,
          issuedOn: c.issuedOn?.toISOString() ?? null,
        }))}
      />
    </Container>
  );
}
