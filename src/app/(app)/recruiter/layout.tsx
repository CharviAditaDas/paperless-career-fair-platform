import { requireRole } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";
import { listRecruiterEvents, pickDefaultEvent } from "@/lib/events";

export default async function RecruiterLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole("RECRUITER");
  const events = session.pid ? await listRecruiterEvents(session.pid) : [];
  const active = pickDefaultEvent(events);
  return (
    <AppShell session={session} contextLabel={active?.name}>
      {children}
    </AppShell>
  );
}
