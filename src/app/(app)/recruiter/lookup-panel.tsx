"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ArrowRight, Timer, ShieldAlert, SearchX } from "lucide-react";
import { CodeInput } from "@/components/code-field";
import { Button } from "@/components/ui";
import { CODE_LENGTH, describeCodeProblem, isValidCodeFormat } from "@/lib/code-format";

type State =
  | { phase: "idle" }
  | { phase: "checking" }
  | { phase: "found" }
  | { phase: "error"; kind: string; message: string };

const ICONS: Record<string, React.ReactNode> = {
  NOT_FOUND: <SearchX size={16} />,
  RATE_LIMITED: <Timer size={16} />,
  FORBIDDEN: <ShieldAlert size={16} />,
  UNAUTHENTICATED: <ShieldAlert size={16} />,
};

export function LookupPanel({ eventId, eventName }: { eventId: string; eventName: string }) {
  const router = useRouter();
  const [code, setCode] = React.useState("");
  const [state, setState] = React.useState<State>({ phase: "idle" });

  const submit = React.useCallback(
    async (value: string) => {
      const problem = describeCodeProblem(value);
      if (problem) {
        setState({ phase: "error", kind: "INVALID", message: problem });
        return;
      }

      setState({ phase: "checking" });
      try {
        const res = await fetch("/api/candidates/lookup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: value, eventId }),
        });
        const data = await res.json();

        if (res.ok && data.ok) {
          setState({ phase: "found" });
          router.push(`/recruiter/candidate/${data.code}?event=${eventId}`);
          return;
        }

        setState({
          phase: "error",
          kind: data.kind ?? "ERROR",
          message:
            data.message ??
            "We couldn't load that candidate right now. Try the code once more in a moment.",
        });
      } catch {
        setState({
          phase: "error",
          kind: "NETWORK",
          message:
            "The connection dropped before we could check that code. Check the venue Wi-Fi and try again.",
        });
      }
    },
    [eventId, router],
  );

  function onChange(next: string) {
    setCode(next);
    if (state.phase === "error") setState({ phase: "idle" });
  }

  const ready = isValidCodeFormat(code);
  const busy = state.phase === "checking" || state.phase === "found";

  return (
    <div>
      <p className="eyebrow mb-3">{eventName}</p>
      <h2 className="text-[26px] sm:text-[30px] font-semibold tracking-[-0.03em] leading-tight">
        Enter the candidate&rsquo;s code
      </h2>
      <p className="mt-2 text-[14px] text-[var(--color-muted)]">
        {CODE_LENGTH} characters, letters and numbers. Case doesn&rsquo;t matter.
      </p>

      <form
        className="mt-7"
        onSubmit={(e) => {
          e.preventDefault();
          void submit(code);
        }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <CodeInput
            value={code}
            onChange={onChange}
            onComplete={(v) => void submit(v)}
            disabled={busy}
            autoFocus
            invalid={state.phase === "error" && state.kind !== "RATE_LIMITED"}
          />
          <Button
            type="submit"
            size="lg"
            disabled={!ready || busy}
            loading={busy}
            className="sm:w-auto w-full"
          >
            {state.phase === "checking"
              ? "Checking…"
              : state.phase === "found"
                ? "Opening profile…"
                : "Open candidate"}
            {!busy && <ArrowRight size={16} />}
          </Button>
        </div>
      </form>

      <div className="mt-5 min-h-[52px]">
        {state.phase === "error" && (
          <div
            role="alert"
            className="animate-rise flex gap-2.5 rounded-[var(--radius-sm)] border border-[#eccbc7] bg-[var(--color-critical-soft)] px-3.5 py-3 max-w-lg"
          >
            <span className="mt-[1px] shrink-0 text-[var(--color-critical)]">
              {ICONS[state.kind] ?? <AlertTriangle size={16} />}
            </span>
            <div>
              <p className="text-[13px] leading-snug text-[var(--color-critical)]">
                {state.message}
              </p>
              {state.kind === "NOT_FOUND" && (
                <p className="mt-1 text-[12px] text-[var(--color-critical)]/75">
                  Candidates must be registered for this fair before their code resolves.
                </p>
              )}
            </div>
          </div>
        )}

        {state.phase === "idle" && code.length === 0 && (
          <p className="text-[13px] text-[var(--color-faint)]">
            Start typing and the profile opens as soon as the sixth character lands.
          </p>
        )}

        {state.phase === "checking" && (
          <div className="flex items-center gap-3 max-w-lg">
            <div className="skeleton h-9 w-9 rounded-full" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-3 w-40" />
              <div className="skeleton h-3 w-24" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
