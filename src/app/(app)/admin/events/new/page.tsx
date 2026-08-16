import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/auth";
import { Container, PageHeader } from "@/components/app-shell";
import { Card } from "@/components/ui";
import { NewEventForm } from "./form";

export const metadata = { title: "New career fair" };

export default async function NewEventPage() {
  await requireRole("ADMIN", "COORDINATOR");
  return (
    <Container>
      <Link
        href="/admin/events"
        className="inline-flex items-center gap-1.5 text-[13px] text-[var(--color-muted)] hover:text-[var(--color-ink)] mb-5"
      >
        <ArrowLeft size={14} />
        All career fairs
      </Link>
      <PageHeader
        eyebrow="Operations"
        title="Create a career fair"
        description="Fairs start as drafts. Add employer booths first, then publish to open candidate registration."
      />
      <Card className="max-w-2xl">
        <NewEventForm />
      </Card>
    </Container>
  );
}
