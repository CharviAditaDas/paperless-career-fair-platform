import { requireRole } from "@/lib/auth";
import { AppShell } from "@/components/app-shell";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole("STUDENT");
  return <AppShell session={session}>{children}</AppShell>;
}
