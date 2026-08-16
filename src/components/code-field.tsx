"use client";

import * as React from "react";
import { CODE_ALPHABET, CODE_LENGTH } from "@/lib/code-format";
import { cn } from "@/lib/utils";

/**
 * The product's signature object.
 *
 * `CodeDisplay` is what a student shows; `CodeInput` is what a recruiter types
 * into. They are intentionally the same six-cell form so both sides of the
 * booth counter recognise the same thing.
 */

export function CodeDisplay({
  code,
  size = "md",
  className,
}: {
  code: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const dims = {
    sm: { box: "h-7 w-6 text-[13px]", gap: "gap-1" },
    md: { box: "h-11 w-9 text-lg", gap: "gap-1.5" },
    lg: { box: "h-16 w-13 text-[28px]", gap: "gap-2" },
  }[size];

  return (
    <div className={cn("code-cells", dims.gap, className)} aria-label={`Candidate code ${code.split("").join(" ")}`}>
      {code.split("").map((c, i) => (
        <span key={i} data-filled="true" className={cn("code-cell", dims.box)} style={{ width: size === "lg" ? 52 : undefined }}>
          {c}
        </span>
      ))}
    </div>
  );
}

export function CodeInput({
  value,
  onChange,
  onComplete,
  disabled,
  autoFocus,
  invalid,
}: {
  value: string;
  onChange: (v: string) => void;
  onComplete?: (v: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  invalid?: boolean;
}) {
  const ref = React.useRef<HTMLInputElement>(null);
  const [focused, setFocused] = React.useState(false);

  React.useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);

  function handle(raw: string) {
    const next = raw
      .toUpperCase()
      .replace(/[\s\-_.]/g, "")
      .split("")
      .filter((c) => /[A-Z0-9]/.test(c))
      .join("")
      .slice(0, CODE_LENGTH);
    onChange(next);
    if (next.length === CODE_LENGTH && [...next].every((c) => CODE_ALPHABET.includes(c))) {
      onComplete?.(next);
    }
  }

  const cells = Array.from({ length: CODE_LENGTH }, (_, i) => value[i] ?? "");
  const activeIndex = Math.min(value.length, CODE_LENGTH - 1);

  return (
    <div
      className="relative inline-block"
      onClick={() => ref.current?.focus()}
      role="group"
      aria-label="Candidate code"
    >
      <input
        ref={ref}
        value={value}
        onChange={(e) => handle(e.target.value)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        disabled={disabled}
        inputMode="text"
        autoCapitalize="characters"
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        maxLength={CODE_LENGTH}
        aria-label={`Candidate code, ${CODE_LENGTH} characters`}
        className="absolute inset-0 h-full w-full opacity-0 cursor-pointer"
      />
      <div className="code-cells gap-2" aria-hidden="true">
        {cells.map((c, i) => (
          <span
            key={i}
            data-filled={c ? "true" : "false"}
            data-active={focused && i === activeIndex && !disabled ? "true" : "false"}
            className={cn(
              "code-cell h-[58px] w-[46px] text-[26px] sm:h-16 sm:w-13 sm:text-[30px]",
              invalid && "border-[var(--color-critical)] bg-[var(--color-critical-soft)]",
              disabled && "opacity-60",
            )}
            style={{ width: undefined }}
          >
            {c || <span className="text-[var(--color-faint)] text-lg font-normal">·</span>}
          </span>
        ))}
      </div>
    </div>
  );
}

export function CopyCode({ code }: { code: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(code);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          setCopied(false);
        }
      }}
      className="text-[12px] font-medium text-[var(--color-muted)] hover:text-[var(--color-ink)] transition-colors underline underline-offset-4 decoration-[var(--color-line-strong)]"
    >
      {copied ? "Copied" : "Copy code"}
    </button>
  );
}
