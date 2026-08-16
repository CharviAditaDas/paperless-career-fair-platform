"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, LogOut, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui";
import { Wordmark } from "@/components/app-shell";

type Item = { href: string; label: string; icon: React.ReactNode };

function isActive(pathname: string, href: string) {
  if (href === "/admin" || href === "/student" || href === "/recruiter" || href === "/desk") {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function NavList({ items, onNavigate }: { items: Item[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <ul className="space-y-0.5">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-2.5 rounded-[var(--radius-sm)] px-2.5 py-2 text-[13.5px] transition-colors",
                active
                  ? "bg-[var(--color-brand-soft)] text-[var(--color-brand)] font-medium"
                  : "text-[var(--color-ink-soft)] hover:bg-[var(--color-sunken)]",
              )}
            >
              <span className={cn("shrink-0", active ? "opacity-100" : "opacity-70")}>
                {item.icon}
              </span>
              <span className="truncate">{item.label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function MobileNav({
  groups,
  name,
  email,
  role,
}: {
  groups: { group: string; items: Item[] }[];
  name: string;
  email: string;
  role: string;
}) {
  const [open, setOpen] = React.useState(false);
  const pathname = usePathname();

  React.useEffect(() => setOpen(false), [pathname]);
  React.useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Open navigation"
        aria-expanded={open}
        className="grid place-items-center h-9 w-9 rounded-[var(--radius-sm)] border border-[var(--color-line-strong)] bg-[var(--color-surface)] text-[var(--color-ink-soft)]"
      >
        <Menu size={17} />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-[rgb(15_20_24/0.35)] backdrop-blur-[2px]"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-[280px] bg-[var(--color-surface)] border-r border-[var(--color-line)] flex flex-col animate-rise">
            <div className="h-14 flex items-center justify-between px-4 border-b border-[var(--color-line)]">
              <Wordmark />
              <button
                onClick={() => setOpen(false)}
                aria-label="Close navigation"
                className="grid place-items-center h-8 w-8 rounded-[var(--radius-sm)] hover:bg-[var(--color-sunken)]"
              >
                <X size={17} />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4">
              {groups.map((g) => (
                <div key={g.group} className="mb-5">
                  <div className="eyebrow px-2 mb-1.5">{g.group}</div>
                  <NavList items={g.items} onNavigate={() => setOpen(false)} />
                </div>
              ))}
            </nav>
            <div className="border-t border-[var(--color-line)] p-3">
              <AccountMenu name={name} email={email} role={role} />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export function AccountMenu({
  name,
  email,
  role,
  compact = false,
}: {
  name: string;
  email: string;
  role: string;
  compact?: boolean;
}) {
  const [open, setOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const ref = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  async function signOut() {
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        className={cn(
          "flex items-center gap-2.5 w-full rounded-[var(--radius-sm)] text-left transition-colors hover:bg-[var(--color-sunken)]",
          compact ? "p-0.5" : "px-2 py-2",
        )}
      >
        <Avatar name={name} size={compact ? 30 : 32} tone="neutral" />
        {!compact && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] font-medium truncate leading-tight">{name}</span>
              <span className="block text-[11.5px] text-[var(--color-muted)] truncate">{role}</span>
            </span>
            <ChevronDown size={14} className="text-[var(--color-faint)] shrink-0" />
          </>
        )}
      </button>

      {open && (
        <div
          role="menu"
          className={cn(
            "absolute z-50 w-[240px] rounded-[var(--radius-md)] border border-[var(--color-line)] bg-[var(--color-surface)] shadow-[var(--shadow-pop)] p-1.5 animate-rise",
            compact ? "right-0 top-[calc(100%+8px)]" : "bottom-[calc(100%+8px)] left-0",
          )}
        >
          <div className="px-2.5 py-2 border-b border-[var(--color-line)] mb-1">
            <p className="text-[13px] font-medium truncate">{name}</p>
            <p className="text-[11.5px] text-[var(--color-muted)] truncate">{email}</p>
          </div>
          <button
            role="menuitem"
            onClick={signOut}
            disabled={signingOut}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-[var(--radius-xs)] text-[13px] text-[var(--color-ink-soft)] hover:bg-[var(--color-sunken)] disabled:opacity-60"
          >
            <LogOut size={15} />
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      )}
    </div>
  );
}
