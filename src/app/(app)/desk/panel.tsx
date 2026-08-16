"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, AlertTriangle, UserCheck } from "lucide-react";
import { CodeInput } from "@/components/code-field";
import { Button } from "@/components/ui";
import { describeCodeProblem, isValidCodeFormat } from "@/lib/code-format";
import { deskCheckIn } from "@/app/actions/admin";
import { useToast } from "@/components/toast";

export function DeskPanel({ eventId, eventName }: { eventId: string; eventName: string }) {
  const router = useRouter();
  const toast = useToast();
  const [code, setCode] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [result, setResult] = React.useState<{ ok: boolean; message: string } | null>(null);

  async function submit(value: string) {
    const problem = describeCodeProblem(value);
    if (problem) {
      setResult({ ok: false, message: problem });
      return;
    }
    setBusy(true);
    setResult(null);
    try {
      const res = await deskCheckIn(eventId, value);
      if (res?.error) {
        setResult({ ok: false, message: res.error });
      } else if (res?.message) {
        setResult({ ok: true, message: res.message });
        toast(res.message);
        setCode("");
        router.refresh();
      }
    } catch {
      setResult({ ok: false, message: "That didn't go through. Try the code again." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="eyebrow mb-3">{eventName}</p>
      <h2 className="text-[26px] sm:text-[30px] font-semibold tracking-[-0.03em] leading-tight">
        Check a candidate in
      </h2>
      <p className="mt-2 text-[14px] text-[var(--color-muted)]">
        Six characters from the candidate&rsquo;s screen. They must already be registered for this
        fair.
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
            onChange={(v) => {
              setCode(v);
              if (result) setResult(null);
            }}
            onComplete={(v) => void submit(v)}
            disabled={busy}
            autoFocus
            invalid={result?.ok === false}
          />
          <Button
            type="submit"
            size="lg"
            disabled={!isValidCodeFormat(code) || busy}
            loading={busy}
            className="w-full sm:w-auto"
          >
            {!busy && <UserCheck size={16} />}
            {busy ? "Checking in…" : "Check in"}
          </Button>
        </div>
      </form>

      <div className="mt-5 min-h-[52px]">
        {result && (
          <div
            role="status"
            className={`animate-rise flex gap-2.5 rounded-[var(--radius-sm)] border px-3.5 py-3 max-w-lg ${
              result.ok
                ? "border-[#c3e0d1] bg-[var(--color-positive-soft)]"
                : "border-[#eccbc7] bg-[var(--color-critical-soft)]"
            }`}
          >
            <span
              className={`mt-[1px] shrink-0 ${
                result.ok ? "text-[var(--color-positive)]" : "text-[var(--color-critical)]"
              }`}
            >
              {result.ok ? <Check size={16} /> : <AlertTriangle size={16} />}
            </span>
            <p
              className={`text-[13px] leading-snug ${
                result.ok ? "text-[var(--color-positive)]" : "text-[var(--color-critical)]"
              }`}
            >
              {result.message}
            </p>
          </div>
        )}
        {!result && (
          <p className="text-[13px] text-[var(--color-faint)]">
            The desk records who checked each candidate in, and when.
          </p>
        )}
      </div>
    </div>
  );
}
