"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Check, LogIn, X } from "lucide-react";
import { Button } from "@/components/ui";
import { useToast } from "@/components/toast";
import { cancelRegistration, checkInToEvent, registerForEvent } from "@/app/actions/student";

export function EventCardActions({
  eventId,
  eventName,
  isRegistered,
  isCheckedIn,
  canRegister,
  full,
  phase,
}: {
  eventId: string;
  eventName: string;
  isRegistered: boolean;
  isCheckedIn: boolean;
  canRegister: boolean;
  full: boolean;
  phase: "upcoming" | "live" | "closed";
}) {
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = React.useState<string | null>(null);

  async function run(kind: string, fn: () => Promise<{ ok?: boolean; error?: string; message?: string } | null>) {
    setBusy(kind);
    try {
      const res = await fn();
      if (res?.error) toast(res.error, "error");
      else if (res?.message) toast(res.message);
      router.refresh();
    } catch {
      toast("That didn't go through. Try again in a moment.", "error");
    } finally {
      setBusy(null);
    }
  }

  if (isCheckedIn) {
    return (
      <div className="w-full text-center">
        <div className="inline-flex items-center gap-2 text-[13.5px] font-medium text-[var(--color-positive)]">
          <Check size={16} />
          You&rsquo;re checked in
        </div>
        <p className="mt-1.5 text-[12px] text-[var(--color-muted)]">
          Recruiters at {eventName} can open your profile.
        </p>
      </div>
    );
  }

  if (isRegistered) {
    return (
      <div className="w-full space-y-2">
        {phase === "live" ? (
          <Button
            className="w-full"
            loading={busy === "checkin"}
            onClick={() => run("checkin", () => checkInToEvent(eventId))}
          >
            {busy !== "checkin" && <LogIn size={15} />}
            Check in to event
          </Button>
        ) : (
          <div className="rounded-[var(--radius-sm)] border border-[var(--color-brand-line)] bg-[var(--color-brand-soft)] px-3 py-2.5 text-center">
            <p className="text-[13px] font-medium text-[var(--color-brand)]">Registered</p>
            <p className="mt-0.5 text-[11.5px] text-[var(--color-brand)]/75">
              {phase === "upcoming" ? "Check in when the fair opens" : "This fair has ended"}
            </p>
          </div>
        )}
        {phase !== "closed" && (
          <Button
            variant="ghost"
            size="sm"
            className="w-full"
            loading={busy === "cancel"}
            onClick={() => run("cancel", () => cancelRegistration(eventId))}
          >
            {busy !== "cancel" && <X size={14} />}
            Cancel registration
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="w-full">
      <Button
        className="w-full"
        disabled={!canRegister}
        loading={busy === "register"}
        onClick={() => run("register", () => registerForEvent(eventId))}
      >
        Register for this fair
      </Button>
      {!canRegister && (
        <p className="mt-2 text-center text-[12px] text-[var(--color-muted)]">
          {full ? "This fair is at capacity." : "Registration isn't open."}
        </p>
      )}
    </div>
  );
}
