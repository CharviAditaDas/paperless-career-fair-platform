"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertTriangle } from "lucide-react";
import { createEvent, type AdminState } from "@/app/actions/admin";
import { Button, Field, Input, Textarea, Select, Divider } from "@/components/ui";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" loading={pending}>
      {pending ? "Creating…" : "Create career fair"}
    </Button>
  );
}

export function NewEventForm() {
  const [state, action] = useActionState<AdminState, FormData>(createEvent, null);

  return (
    <form action={action} className="px-5 py-6 space-y-5">
      {state?.error && (
        <div
          role="alert"
          className="flex gap-2.5 rounded-[var(--radius-sm)] border border-[#eccbc7] bg-[var(--color-critical-soft)] px-3.5 py-3"
        >
          <AlertTriangle size={16} className="mt-[1px] shrink-0 text-[var(--color-critical)]" />
          <p className="text-[13px] text-[var(--color-critical)]">{state.error}</p>
        </div>
      )}

      <Field label="Fair name" required>
        <Input name="name" placeholder="Annual Career Fair 2026" required maxLength={140} />
      </Field>

      <Field label="Description" hint="Shown to candidates">
        <Textarea
          name="description"
          rows={3}
          maxLength={1000}
          placeholder="Who should attend, which sectors are represented, what to bring."
        />
      </Field>

      <Field label="Venue" required>
        <Input name="venue" placeholder="Main Atrium, Academic Block" required maxLength={160} />
      </Field>

      <Divider />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Fair starts" required>
          <Input name="startsAt" type="datetime-local" required />
        </Field>
        <Field label="Fair ends" required>
          <Input name="endsAt" type="datetime-local" required />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Registration opens" required>
          <Input name="registrationOpensAt" type="datetime-local" required />
        </Field>
        <Field label="Registration closes" required>
          <Input name="registrationClosesAt" type="datetime-local" required />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Capacity" hint="Optional">
          <Input name="capacity" type="number" min={1} placeholder="No limit" />
        </Field>
        <Field label="Initial status">
          <Select name="status" defaultValue="DRAFT">
            <option value="DRAFT">Draft — not visible to candidates</option>
            <option value="PUBLISHED">Published — registration open</option>
          </Select>
        </Field>
      </div>

      <div className="flex justify-end pt-1">
        <Submit />
      </div>
    </form>
  );
}
