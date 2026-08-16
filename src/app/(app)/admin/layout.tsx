import { requireRole } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";
import { listAdminEvents, pickDefaultEvent } from "@/lib/events";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole("ADMIN", "COORDINATOR");
  const events = await listAdminEvents();
  const active = pickDefaultEvent(events);
  return (
    <AppShell session={session} contextLabel={active?.name}>
      {children}
    </AppShell>
  );
}
