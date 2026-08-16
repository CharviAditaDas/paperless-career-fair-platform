import Link from "next/link";
import {
  LayoutDashboard,
  UserRound,
  FileText,
  CalendarDays,
  Search,
  Star,
  History,
  Building2,
  Users,
  BarChart3,
  ClipboardList,
  ScanLine,
  ShieldCheck,
} from "lucide-react";
import type { SessionPayload } from "@/lib/session";
import type { Role } from "@/db/schema";
import { NavList, MobileNav, AccountMenu } from "@/components/nav";

export type NavItem = { href: string; label: string; icon: React.ReactNode };

const ICON = 17;

export function navForRole(role: Role): { group: string; items: NavItem[] }[] {
  switch (role) {
    case "STUDENT":
      return [
        {
          group: "Your fair",
          items: [
            { href: "/student", label: "Overview", icon: <LayoutDashboard size={ICON} /> },
            { href: "/student/profile", label: "Candidate profile", icon: <UserRound size={ICON} /> },
            { href: "/student/resume", label: "Résumé", icon: <FileText size={ICON} /> },
            { href: "/student/events", label: "Career fairs", icon: <CalendarDays size={ICON} /> },
          ],
        },
      ];
    case "RECRUITER":
      return [
        {
          group: "At the booth",
          items: [
            { href: "/recruiter", label: "Find candidate", icon: <Search size={ICON} /> },
            { href: "/recruiter/favorites", label: "Favourites", icon: <Star size={ICON} /> },
            { href: "/recruiter/pipeline", label: "Candidate pipeline", icon: <History size={ICON} /> },
          ],
        },
        {
          group: "Company",
          items: [
            { href: "/recruiter/company", label: "Employer profile", icon: <Building2 size={ICON} /> },
          ],
        },
      ];
    case "ADMIN":
    case "COORDINATOR":
      return [
        {
          group: "Operations",
          items: [
            { href: "/admin", label: "Fair overview", icon: <LayoutDashboard size={ICON} /> },
            { href: "/admin/events", label: "Career fairs", icon: <CalendarDays size={ICON} /> },
            { href: "/desk", label: "Check-in desk", icon: <ScanLine size={ICON} /> },
          ],
        },
        {
          group: "Directory",
          items: [
            { href: "/admin/candidates", label: "Candidate directory", icon: <Users size={ICON} /> },
            { href: "/admin/employers", label: "Employer management", icon: <Building2 size={ICON} /> },
            { href: "/admin/recruiters", label: "Recruiter accounts", icon: <UserRound size={ICON} /> },
          ],
        },
        {
          group: "Insight",
          items: [
            { href: "/admin/analytics", label: "Analytics", icon: <BarChart3 size={ICON} /> },
            { href: "/admin/reports", label: "Reports", icon: <ClipboardList size={ICON} /> },
            { href: "/admin/audit", label: "Audit trail", icon: <ShieldCheck size={ICON} /> },
          ],
        },
      ];
    case "VOLUNTEER":
      return [
        {
          group: "Event floor",
          items: [{ href: "/desk", label: "Check-in desk", icon: <ScanLine size={ICON} /> }],
        },
      ];
    default:
      return [];
  }
}

const ROLE_LABEL: Record<Role, string> = {
  STUDENT: "Candidate",
  RECRUITER: "Recruiter",
  ADMIN: "Career Services",
  COORDINATOR: "Coordinator",
  VOLUNTEER: "Event volunteer",
};

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-2.5 group">
      <span
        className="grid place-items-center h-7 w-7 rounded-[6px] bg-[var(--color-brand)] text-white font-mono text-[13px] font-semibold shrink-0"
        aria-hidden="true"
      >
        K
      </span>
      {!compact && (
        <span className="text-[15px] font-semibold tracking-[-0.02em] leading-none">Kiosk</span>
      )}
    </Link>
  );
}

export function AppShell({
  session,
  contextLabel,
  children,
}: {
  session: SessionPayload;
  contextLabel?: string;
  children: React.ReactNode;
}) {
  const groups = navForRole(session.role);

  return (
    <div className="min-h-dvh flex">
      {/* Sidebar — desktop */}
      <aside className="hidden lg:flex w-[248px] shrink-0 flex-col border-r border-[var(--color-line)] bg-[var(--color-surface)] sticky top-0 h-dvh">
        <div className="h-14 flex items-center px-5 border-b border-[var(--color-line)]">
          <Wordmark />
        </div>
        <nav className="flex-1 overflow-y-auto scroll-slim px-3 py-4">
          {groups.map((g) => (
            <div key={g.group} className="mb-5">
              <div className="eyebrow px-2 mb-1.5">{g.group}</div>
              <NavList items={g.items} />
            </div>
          ))}
        </nav>
        <div className="border-t border-[var(--color-line)] p-3">
          <AccountMenu name={session.name} email={session.email} role={ROLE_LABEL[session.role]} />
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top bar */}
        <header className="h-14 shrink-0 sticky top-0 z-30 flex items-center gap-3 px-4 sm:px-6 border-b border-[var(--color-line)] bg-[var(--color-surface)]/85 backdrop-blur-md no-print">
          <div className="lg:hidden flex items-center gap-3">
            <MobileNav groups={groups} name={session.name} email={session.email} role={ROLE_LABEL[session.role]} />
            <Wordmark compact />
          </div>
          {contextLabel && (
            <div className="hidden sm:flex items-center gap-2 min-w-0">
              <span className="eyebrow">Active fair</span>
              <span className="text-[13px] font-medium truncate">{contextLabel}</span>
            </div>
          )}
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden sm:inline text-[12px] text-[var(--color-muted)]">
              {ROLE_LABEL[session.role]}
            </span>
            <span className="lg:hidden">
              <AccountMenu
                compact
                name={session.name}
                email={session.email}
                role={ROLE_LABEL[session.role]}
              />
            </span>
          </div>
        </header>

        <main id="main" className="flex-1 min-w-0">
          {children}
        </main>
      </div>
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
      <div className="min-w-0">
        {eyebrow && <div className="eyebrow mb-2">{eyebrow}</div>}
        <h1 className="display-lg">{title}</h1>
        {description && (
          <p className="mt-2 text-[14px] leading-relaxed text-[var(--color-muted)] max-w-2xl">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

export function Container({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`mx-auto w-full max-w-[1180px] px-4 sm:px-6 py-6 sm:py-8 ${className}`}>
      {children}
    </div>
  );
}
