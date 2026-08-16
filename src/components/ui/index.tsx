import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Button                                                                     */
/* -------------------------------------------------------------------------- */

type ButtonVariant = "primary" | "secondary" | "ghost" | "danger" | "signal";
type ButtonSize = "sm" | "md" | "lg";

const buttonBase =
  "inline-flex items-center justify-center gap-2 font-medium rounded-[var(--radius-sm)] " +
  "transition-[background,color,border-color,box-shadow] duration-150 select-none " +
  "disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap";

const buttonVariants: Record<ButtonVariant, string> = {
  primary:
    "bg-[var(--color-brand)] text-white border border-[var(--color-brand)] hover:bg-[var(--color-brand-hover)] shadow-[var(--shadow-card)]",
  secondary:
    "bg-[var(--color-surface)] text-[var(--color-ink)] border border-[var(--color-line-strong)] hover:bg-[var(--color-sunken)]",
  ghost:
    "bg-transparent text-[var(--color-ink-soft)] border border-transparent hover:bg-[var(--color-sunken)]",
  danger:
    "bg-[var(--color-critical)] text-white border border-[var(--color-critical)] hover:brightness-110",
  signal:
    "bg-[var(--color-signal-soft)] text-[var(--color-signal)] border border-[var(--color-signal-line)] hover:bg-[#f7e9d4]",
};

const buttonSizes: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-[15px]",
};

export function buttonClass(variant: ButtonVariant = "primary", size: ButtonSize = "md", extra?: string) {
  return cn(buttonBase, buttonVariants[variant], buttonSizes[size], extra);
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  loading,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}) {
  return (
    <button
      className={buttonClass(variant, size, className)}
      disabled={props.disabled || loading}
      {...props}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function LinkButton({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  ...rest
}: React.ComponentProps<typeof Link> & { variant?: ButtonVariant; size?: ButtonSize }) {
  return (
    <Link href={href} className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </Link>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg
      className={cn("animate-spin", className)}
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" opacity="0.25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Surfaces                                                                   */
/* -------------------------------------------------------------------------- */

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "bg-[var(--color-surface)] border border-[var(--color-line)] rounded-[var(--radius-lg)] shadow-[var(--shadow-card)]",
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--color-line)]",
        className,
      )}
    >
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold tracking-[-0.01em]">{title}</h2>
        {description && (
          <p className="mt-0.5 text-[13px] text-[var(--color-muted)] leading-relaxed">
            {description}
          </p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function SectionTitle({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 mb-3">
      <h3 className="eyebrow">{children}</h3>
      {hint && <span className="text-[12px] text-[var(--color-faint)]">{hint}</span>}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Badges                                                                     */
/* -------------------------------------------------------------------------- */

export type BadgeTone =
  | "neutral"
  | "brand"
  | "signal"
  | "positive"
  | "caution"
  | "critical"
  | "info";

const badgeTones: Record<BadgeTone, string> = {
  neutral: "bg-[var(--color-sunken)] text-[var(--color-ink-soft)] border-[var(--color-line-strong)]",
  brand: "bg-[var(--color-brand-soft)] text-[var(--color-brand)] border-[var(--color-brand-line)]",
  signal: "bg-[var(--color-signal-soft)] text-[var(--color-signal)] border-[var(--color-signal-line)]",
  positive: "bg-[var(--color-positive-soft)] text-[var(--color-positive)] border-[#c3e0d1]",
  caution: "bg-[var(--color-caution-soft)] text-[var(--color-caution)] border-[#e6d5a8]",
  critical: "bg-[var(--color-critical-soft)] text-[var(--color-critical)] border-[#eccbc7]",
  info: "bg-[var(--color-info-soft)] text-[var(--color-info)] border-[#c4d6e5]",
};

export function Badge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 border rounded-full px-2 py-[2px] text-[11px] font-medium leading-4",
        badgeTones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Form controls                                                              */
/* -------------------------------------------------------------------------- */

const fieldBase =
  "w-full bg-[var(--color-surface)] border border-[var(--color-line-strong)] rounded-[var(--radius-sm)] " +
  "px-3 text-sm text-[var(--color-ink)] placeholder:text-[var(--color-faint)] " +
  "transition-[border-color,box-shadow] focus:border-[var(--color-brand)] " +
  "focus:ring-2 focus:ring-[var(--color-brand-soft)] focus:outline-none disabled:bg-[var(--color-sunken)]";

export function Field({
  label,
  hint,
  error,
  required,
  children,
  className,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="flex items-baseline gap-1.5 mb-1.5">
        <span className="text-[13px] font-medium text-[var(--color-ink-soft)]">{label}</span>
        {required && <span className="text-[var(--color-critical)] text-[13px]">*</span>}
        {hint && <span className="text-[12px] text-[var(--color-faint)] ml-auto">{hint}</span>}
      </span>
      {children}
      {error && <span className="mt-1 block text-[12px] text-[var(--color-critical)]">{error}</span>}
    </label>
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(fieldBase, "h-10", className)} {...props} />;
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(fieldBase, "py-2 min-h-24 leading-relaxed", className)} {...props} />;
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={cn(fieldBase, "h-10 pr-8 appearance-none bg-no-repeat", className)}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M2.5 4.5 6 8l3.5-3.5' stroke='%236b7480' stroke-width='1.4' fill='none' stroke-linecap='round'/%3E%3C/svg%3E\")",
        backgroundPosition: "right 10px center",
      }}
      {...props}
    >
      {children}
    </select>
  );
}

/* -------------------------------------------------------------------------- */
/* Table                                                                      */
/* -------------------------------------------------------------------------- */

export function Table({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-x-auto scroll-slim", className)}>
      <table className="w-full text-sm border-collapse">{children}</table>
    </div>
  );
}

export function Th({
  children,
  className,
  align = "left",
}: {
  children?: React.ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
}) {
  return (
    <th
      scope="col"
      className={cn(
        "eyebrow px-4 py-2.5 border-b border-[var(--color-line)] bg-[var(--color-canvas)]/60 font-medium",
        align === "right" && "text-right",
        align === "center" && "text-center",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  className,
  align = "left",
}: {
  children?: React.ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
}) {
  return (
    <td
      className={cn(
        "px-4 py-3 border-b border-[var(--color-line)] align-middle",
        align === "right" && "text-right",
        align === "center" && "text-center",
        className,
      )}
    >
      {children}
    </td>
  );
}

export function Tr({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr className={cn("hover:bg-[var(--color-canvas)] transition-colors", className)} {...props}>
      {children}
    </tr>
  );
}

/* -------------------------------------------------------------------------- */
/* States                                                                     */
/* -------------------------------------------------------------------------- */

export function EmptyState({
  title,
  body,
  action,
  icon,
}: {
  title: string;
  body: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center text-center px-6 py-14">
      {icon && (
        <div className="mb-4 h-11 w-11 grid place-items-center rounded-[var(--radius-md)] bg-[var(--color-brand-soft)] text-[var(--color-brand)]">
          {icon}
        </div>
      )}
      <h3 className="text-[15px] font-semibold">{title}</h3>
      <p className="mt-1.5 max-w-sm text-[13px] leading-relaxed text-[var(--color-muted)]">{body}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton h-4 w-full", className)} />;
}

export function Avatar({
  name,
  size = 36,
  tone,
}: {
  name: string;
  size?: number;
  tone?: "brand" | "signal" | "neutral";
}) {
  const parts = name.trim().split(/\s+/);
  const text = ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
  const tones = {
    brand: "bg-[var(--color-brand-soft)] text-[var(--color-brand)] border-[var(--color-brand-line)]",
    signal: "bg-[var(--color-signal-soft)] text-[var(--color-signal)] border-[var(--color-signal-line)]",
    neutral: "bg-[var(--color-sunken)] text-[var(--color-ink-soft)] border-[var(--color-line-strong)]",
  };
  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-grid place-items-center rounded-full border font-medium shrink-0",
        tones[tone ?? "brand"],
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.36) }}
    >
      {text}
    </span>
  );
}

export function Stat({
  label,
  value,
  sub,
  tone = "neutral",
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  tone?: "neutral" | "brand" | "signal";
}) {
  return (
    <div className="px-5 py-4">
      <div className="eyebrow">{label}</div>
      <div
        className={cn(
          "numeric mt-2 text-[28px] leading-none font-semibold tracking-[-0.03em]",
          tone === "brand" && "text-[var(--color-brand)]",
          tone === "signal" && "text-[var(--color-signal)]",
        )}
      >
        {value}
      </div>
      {sub && <div className="mt-1.5 text-[12px] text-[var(--color-muted)]">{sub}</div>}
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn("h-px bg-[var(--color-line)]", className)} />;
}
