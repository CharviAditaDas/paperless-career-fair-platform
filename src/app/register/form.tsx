"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertTriangle } from "lucide-react";
import { registerStudent, type FormState } from "@/app/actions/auth";
import { Button, Field, Input, Divider } from "@/components/ui";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" loading={pending}>
      {pending ? "Creating your account…" : "Create account and get my code"}
    </Button>
  );
}

export function RegisterForm() {
  const [state, action] = useActionState<FormState, FormData>(registerStudent, null);
  const err = state?.fieldErrors ?? {};
  const currentYear = new Date().getFullYear();

  return (
    <form action={action} className="space-y-5" noValidate>
      {state?.error && (
        <div
          role="alert"
          className="flex gap-2.5 rounded-[var(--radius-sm)] border border-[#eccbc7] bg-[var(--color-critical-soft)] px-3.5 py-3"
        >
          <AlertTriangle size={16} className="mt-[1px] shrink-0 text-[var(--color-critical)]" />
          <p className="text-[13px] leading-snug text-[var(--color-critical)]">{state.error}</p>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="First name" error={err.firstName} required>
          <Input name="firstName" autoComplete="given-name" required />
        </Field>
        <Field label="Last name" error={err.lastName} required>
          <Input name="lastName" autoComplete="family-name" required />
        </Field>
      </div>

      <Field label="Email address" error={err.email} hint="Use your university address" required>
        <Input name="email" type="email" autoComplete="email" required />
      </Field>

      <Divider />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Password" error={err.password} hint="10+ characters" required>
          <Input name="password" type="password" autoComplete="new-password" required />
        </Field>
        <Field label="Confirm password" error={err.confirm} required>
          <Input name="confirm" type="password" autoComplete="new-password" required />
        </Field>
      </div>

      <Divider />

      <p className="text-[12px] text-[var(--color-faint)] -mb-1">
        Optional now — you can complete all of this from your profile later.
      </p>

      <Field label="University" error={err.university}>
        <Input name="university" placeholder="BITS Pilani, Dubai Campus" autoComplete="organization" />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Programme" error={err.program}>
          <Input name="program" placeholder="B.E. Computer Science" />
        </Field>
        <Field label="Graduation year" error={err.graduationYear}>
          <Input
            name="graduationYear"
            type="number"
            inputMode="numeric"
            min={2020}
            max={2035}
            placeholder={String(currentYear + 1)}
          />
        </Field>
      </div>

      <Submit />
    </form>
  );
}
