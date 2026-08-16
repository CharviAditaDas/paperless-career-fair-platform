"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, Plus } from "lucide-react";
import { toggleEmployerAtEvent } from "@/app/actions/admin";
import { useToast } from "@/components/toast";
import { Spinner } from "@/components/ui";
import { cn } from "@/lib/utils";

export function EmployerToggle({
  eventId,
  employerId,
  name,
  industry,
  attending,
}: {
  eventId: string;
  employerId: string;
  name: string;
  industry: string;
  attending: boolean;
}) {
  const toast = useToast();
  const router = useRouter();
  const [on, setOn] = React.useState(attending);
  const [busy, setBusy] = React.useState(false);

  async function toggle() {
    const next = !on;
    setOn(next);
    setBusy(true);
    const res = await toggleEmployerAtEvent(eventId, employerId, next);
    if (res?.error) {
      setOn(!next);
      toast(res.error, "error");
    } else if (res?.message) {
      toast(res.message);
    }
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex items-center gap-3 px-5 py-3">
      <div className="min-w-0 flex-1">
        <p className="text-[13.5px] font-medium truncate">{name}</p>
        <p className="text-[12px] text-[var(--color-muted)] truncate">{industry}</p>
      </div>
      <button
        onClick={toggle}
        disabled={busy}
        aria-pressed={on}
        className={cn(
          "inline-flex items-center gap-1.5 h-8 px-3 rounded-[var(--radius-sm)] border text-[12.5px] font-medium transition-colors shrink-0 disabled:opacity-60",
          on
            ? "border-[var(--color-brand-line)] bg-[var(--color-brand-soft)] text-[var(--color-brand)]"
            : "border-[var(--color-line-strong)] bg-[var(--color-surface)] text-[var(--color-ink-soft)] hover:bg-[var(--color-sunken)]",
        )}
      >
        {busy ? <Spinner /> : on ? <Check size={13} /> : <Plus size={13} />}
        {on ? "Attending" : "Add booth"}
      </button>
    </div>
  );
}
