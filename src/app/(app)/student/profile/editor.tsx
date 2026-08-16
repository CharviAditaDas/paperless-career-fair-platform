"use client";

import * as React from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Plus, Trash2, Check, GraduationCap, Briefcase, FolderGit2, BadgeCheck } from "lucide-react";
import {
  addCertification,
  addEducation,
  addExperience,
  addProject,
  removeEntry,
  updateProfile,
  type ActionState,
} from "@/app/actions/profile";
import {
  Button,
  Card,
  CardHeader,
  Field,
  Input,
  Textarea,
  Badge,
  EmptyState,
} from "@/components/ui";
import { useToast } from "@/components/toast";
import { formatDate } from "@/lib/utils";

type Initial = Record<string, string | boolean>;

function SaveBar({ dirty }: { dirty: boolean }) {
  const { pending } = useFormStatus();
  return (
    <div className="sticky bottom-0 z-20 -mx-5 mt-2 flex items-center justify-between gap-4 border-t border-[var(--color-line)] bg-[var(--color-surface)]/95 px-5 py-3 backdrop-blur-sm">
      <p className="text-[12.5px] text-[var(--color-muted)]">
        {dirty ? "You have unsaved changes." : "All changes saved."}
      </p>
      <Button type="submit" loading={pending} disabled={!dirty && !pending}>
        {pending ? "Saving…" : "Save changes"}
      </Button>
    </div>
  );
}

export function ProfileEditor({
  initial,
  educations,
  experiences,
  projects,
  certifications,
}: {
  initial: Initial;
  educations: { id: string; institution: string; degree: string; fieldOfStudy: string | null; startYear: number; endYear: number | null; grade: string | null }[];
  experiences: { id: string; organisation: string; title: string; location: string | null; startDate: string; endDate: string | null; isCurrent: boolean; description: string | null }[];
  projects: { id: string; title: string; description: string; technologies: string[]; link: string | null }[];
  certifications: { id: string; name: string; issuer: string; issuedOn: string | null; credentialUrl: string | null }[];
}) {
  const toast = useToast();
  const [state, action] = useActionState<ActionState, FormData>(updateProfile, null);
  const [dirty, setDirty] = React.useState(false);
  const err = state?.fieldErrors ?? {};

  React.useEffect(() => {
    if (state?.ok) {
      toast("Profile saved");
      setDirty(false);
    } else if (state?.error) {
      toast(state.error, "error");
    }
  }, [state, toast]);

  return (
    <div className="space-y-5">
      <form action={action} onChange={() => setDirty(true)}>
        <Card>
          <CardHeader title="About you" description="The header of your profile." />
          <div className="px-5 py-5 space-y-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="First name" error={err.firstName} required>
                <Input name="firstName" defaultValue={String(initial.firstName)} required />
              </Field>
              <Field label="Last name" error={err.lastName} required>
                <Input name="lastName" defaultValue={String(initial.lastName)} required />
              </Field>
            </div>

            <Field label="Headline" hint="One line" error={err.headline}>
              <Input
                name="headline"
                defaultValue={String(initial.headline)}
                placeholder="Final-year CS student focused on data engineering"
                maxLength={140}
              />
            </Field>

            <Field label="Professional summary" error={err.summary}>
              <Textarea
                name="summary"
                defaultValue={String(initial.summary)}
                rows={4}
                maxLength={1500}
                placeholder="Two or three sentences on what you do, what you've built and the roles you're looking for."
              />
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Phone" error={err.phone}>
                <Input name="phone" type="tel" defaultValue={String(initial.phone)} placeholder="+971 50 000 0000" />
              </Field>
              <Field label="Location" error={err.location}>
                <Input name="location" defaultValue={String(initial.location)} placeholder="Dubai, UAE" />
              </Field>
            </div>

            <label className="flex items-start gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                name="openToRelocate"
                defaultChecked={Boolean(initial.openToRelocate)}
                className="mt-[3px] h-4 w-4 rounded-[3px] border-[var(--color-line-strong)] accent-[var(--color-brand)]"
              />
              <span>
                <span className="block text-[13.5px] font-medium">Open to relocating</span>
                <span className="block text-[12.5px] text-[var(--color-muted)]">
                  Shown as a badge on your profile.
                </span>
              </span>
            </label>
          </div>
        </Card>

        <Card className="mt-5">
          <CardHeader title="Academics" description="Your current programme." />
          <div className="px-5 py-5 grid gap-4 sm:grid-cols-2">
            <Field label="University" error={err.university}>
              <Input name="university" defaultValue={String(initial.university)} />
            </Field>
            <Field label="Degree" error={err.degree}>
              <Input name="degree" defaultValue={String(initial.degree)} placeholder="B.E." />
            </Field>
            <Field label="Programme" error={err.program}>
              <Input name="program" defaultValue={String(initial.program)} placeholder="Computer Science" />
            </Field>
            <Field label="Specialisation" error={err.specialization}>
              <Input name="specialization" defaultValue={String(initial.specialization)} />
            </Field>
            <Field label="Graduation year" error={err.graduationYear}>
              <Input name="graduationYear" type="number" min={2018} max={2040} defaultValue={String(initial.graduationYear)} />
            </Field>
            <Field label="CGPA" hint="Out of 10" error={err.cgpa}>
              <Input name="cgpa" type="number" step="0.01" min={0} max={10} defaultValue={String(initial.cgpa)} />
            </Field>
          </div>
        </Card>

        <Card className="mt-5">
          <CardHeader
            title="Skills"
            description="Separate with commas. Recruiters filter their pipeline on these."
          />
          <div className="px-5 py-5">
            <Field label="Skills" error={err.skills}>
              <Textarea
                name="skills"
                defaultValue={String(initial.skills)}
                rows={3}
                placeholder="Python, SQL, React, Power BI, Financial modelling"
              />
            </Field>
          </div>
        </Card>

        <Card className="mt-5">
          <CardHeader title="Professional links" />
          <div className="px-5 py-5 space-y-4">
            <Field label="LinkedIn" error={err.linkedinUrl}>
              <Input name="linkedinUrl" type="url" defaultValue={String(initial.linkedinUrl)} placeholder="https://linkedin.com/in/…" />
            </Field>
            <Field label="GitHub" error={err.githubUrl}>
              <Input name="githubUrl" type="url" defaultValue={String(initial.githubUrl)} placeholder="https://github.com/…" />
            </Field>
            <Field label="Portfolio" error={err.portfolioUrl}>
              <Input name="portfolioUrl" type="url" defaultValue={String(initial.portfolioUrl)} />
            </Field>
          </div>
          <div className="px-5">
            <SaveBar dirty={dirty} />
          </div>
        </Card>
      </form>

      <RepeatableSection
        title="Education"
        description={`${educations.length} entr${educations.length === 1 ? "y" : "ies"}`}
        icon={<GraduationCap size={20} />}
        emptyTitle="No education added"
        emptyBody="Add your degree so recruiters can see where you studied and when you finish."
        kind="education"
        items={educations.map((e) => ({
          id: e.id,
          primary: e.degree,
          secondary: `${e.institution}${e.fieldOfStudy ? ` · ${e.fieldOfStudy}` : ""}`,
          meta: `${e.startYear}–${e.endYear ?? "present"}${e.grade ? ` · ${e.grade}` : ""}`,
        }))}
        action={addEducation}
        fields={
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Institution" required>
                <Input name="institution" required />
              </Field>
              <Field label="Qualification" required>
                <Input name="degree" placeholder="B.E. Computer Science" required />
              </Field>
            </div>
            <Field label="Field of study">
              <Input name="fieldOfStudy" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Start year" required>
                <Input name="startYear" type="number" min={1980} max={2040} required />
              </Field>
              <Field label="End year">
                <Input name="endYear" type="number" min={1980} max={2040} />
              </Field>
              <Field label="Grade">
                <Input name="grade" placeholder="8.7 CGPA" />
              </Field>
            </div>
          </>
        }
      />

      <RepeatableSection
        title="Experience"
        description={`${experiences.length} entr${experiences.length === 1 ? "y" : "ies"}`}
        icon={<Briefcase size={20} />}
        emptyTitle="No experience added"
        emptyBody="Internships and part-time roles count. Recruiters read this section first."
        kind="experience"
        items={experiences.map((e) => ({
          id: e.id,
          primary: e.title,
          secondary: `${e.organisation}${e.location ? ` · ${e.location}` : ""}`,
          meta: `${formatDate(e.startDate)} — ${e.isCurrent ? "Present" : formatDate(e.endDate)}`,
        }))}
        action={addExperience}
        fields={
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Role" required>
                <Input name="title" required />
              </Field>
              <Field label="Organisation" required>
                <Input name="organisation" required />
              </Field>
            </div>
            <Field label="Location">
              <Input name="location" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Start date" required>
                <Input name="startDate" type="date" required />
              </Field>
              <Field label="End date" hint="Leave blank if current">
                <Input name="endDate" type="date" />
              </Field>
            </div>
            <label className="flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                name="isCurrent"
                className="h-4 w-4 rounded-[3px] accent-[var(--color-brand)]"
              />
              <span className="text-[13.5px]">I currently work here</span>
            </label>
            <Field label="What you did">
              <Textarea name="description" rows={3} maxLength={800} />
            </Field>
          </>
        }
      />

      <RepeatableSection
        title="Projects"
        description={`${projects.length} listed`}
        icon={<FolderGit2 size={20} />}
        emptyTitle="No projects yet"
        emptyBody="A shipped project with a link is often what a recruiter remembers after the fair."
        kind="project"
        items={projects.map((p) => ({
          id: p.id,
          primary: p.title,
          secondary: p.description,
          meta: p.technologies.join(" · "),
        }))}
        action={addProject}
        fields={
          <>
            <Field label="Title" required>
              <Input name="title" required />
            </Field>
            <Field label="Description" required>
              <Textarea name="description" rows={3} maxLength={800} required />
            </Field>
            <Field label="Technologies" hint="Comma separated">
              <Input name="technologies" placeholder="Next.js, PostgreSQL, Drizzle" />
            </Field>
            <Field label="Link">
              <Input name="link" type="url" placeholder="https://github.com/…" />
            </Field>
          </>
        }
      />

      <RepeatableSection
        title="Certifications"
        description={`${certifications.length} listed`}
        icon={<BadgeCheck size={20} />}
        emptyTitle="No certifications added"
        emptyBody="Cloud, analytics or language certifications go here."
        kind="certification"
        items={certifications.map((c) => ({
          id: c.id,
          primary: c.name,
          secondary: c.issuer,
          meta: c.issuedOn ? formatDate(c.issuedOn) : "",
        }))}
        action={addCertification}
        fields={
          <>
            <Field label="Certification" required>
              <Input name="name" required />
            </Field>
            <Field label="Issued by" required>
              <Input name="issuer" required />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Issued on">
                <Input name="issuedOn" type="date" />
              </Field>
              <Field label="Credential link">
                <Input name="credentialUrl" type="url" />
              </Field>
            </div>
          </>
        }
      />
    </div>
  );
}

function AddButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="sm" loading={pending}>
      {!pending && <Check size={14} />}
      {pending ? "Adding…" : "Add"}
    </Button>
  );
}

function RepeatableSection({
  title,
  description,
  icon,
  emptyTitle,
  emptyBody,
  items,
  fields,
  action,
  kind,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
  emptyTitle: string;
  emptyBody: string;
  items: { id: string; primary: string; secondary: string; meta: string }[];
  fields: React.ReactNode;
  action: (prev: ActionState, fd: FormData) => Promise<ActionState>;
  kind: string;
}) {
  const toast = useToast();
  const [open, setOpen] = React.useState(false);
  const [state, formAction] = useActionState<ActionState, FormData>(action, null);
  const formRef = React.useRef<HTMLFormElement>(null);

  React.useEffect(() => {
    if (state?.ok) {
      toast(`${title} entry added`);
      setOpen(false);
      formRef.current?.reset();
    } else if (state?.error) {
      toast(state.error, "error");
    }
  }, [state, title, toast]);

  return (
    <Card>
      <CardHeader
        title={title}
        description={description}
        action={
          <Button variant={open ? "ghost" : "secondary"} size="sm" onClick={() => setOpen((o) => !o)}>
            {open ? "Cancel" : <><Plus size={14} /> Add</>}
          </Button>
        }
      />

      {open && (
        <form ref={formRef} action={formAction} className="px-5 py-5 space-y-4 border-b border-[var(--color-line)] bg-[var(--color-canvas)]">
          {fields}
          <div className="flex justify-end">
            <AddButton />
          </div>
        </form>
      )}

      {items.length === 0 ? (
        <EmptyState icon={icon} title={emptyTitle} body={emptyBody} />
      ) : (
        <ul className="divide-y divide-[var(--color-line)]">
          {items.map((it) => (
            <li key={it.id} className="px-5 py-4 flex items-start gap-4 group">
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-medium">{it.primary}</p>
                <p className="mt-0.5 text-[13px] text-[var(--color-ink-soft)] line-clamp-2">
                  {it.secondary}
                </p>
                {it.meta && (
                  <p className="mt-1 text-[12px] text-[var(--color-faint)]">{it.meta}</p>
                )}
              </div>
              <form action={removeEntry.bind(null, kind, it.id)}>
                <button
                  type="submit"
                  aria-label={`Remove ${it.primary}`}
                  className="text-[var(--color-faint)] hover:text-[var(--color-critical)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity p-1"
                >
                  <Trash2 size={14} />
                </button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
