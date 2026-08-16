import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { getSession, HOME_FOR_ROLE } from "@/lib/auth";
import { LinkButton } from "@/components/ui";

export const metadata = { title: "Access denied" };

export default async function DeniedPage() {
  const session = await getSession();
  return (
    <div className="min-h-dvh grid place-items-center px-5">
      <main id="main" className="w-full max-w-[440px] text-center">
        <div className="mx-auto mb-5 grid h-12 w-12 place-items-center rounded-[var(--radius-md)] bg-[var(--color-critical-soft)] text-[var(--color-critical)]">
          <ShieldAlert size={22} />
        </div>
        <h1 className="text-[24px] font-semibold tracking-[-0.03em]">
          That area isn&rsquo;t part of your workspace
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-[var(--color-muted)]">
          Your account doesn&rsquo;t have permission for this section. If you believe it should,
          ask the Career Services Division to review your role.
        </p>
        <div className="mt-7 flex justify-center gap-2">
          {session ? (
            <LinkButton href={HOME_FOR_ROLE[session.role]}>Back to your workspace</LinkButton>
          ) : (
            <LinkButton href="/login">Sign in</LinkButton>
          )}
          <Link
            href="/"
            className="inline-flex items-center px-4 h-10 text-sm text-[var(--color-muted)] hover:text-[var(--color-ink)]"
          >
            Home
          </Link>
        </div>
      </main>
    </div>
  );
}
