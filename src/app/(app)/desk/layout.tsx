import { requireRole } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";

export default async function DeskLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole("VOLUNTEER", "COORDINATOR", "ADMIN");
  return <AppShell session={session}>{children}</AppShell>;
}
