"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { AlertTriangle } from "lucide-react";
import { signIn, type FormState } from "@/app/actions/auth";
import { Button, Field, Input } from "@/components/ui";

function Submit() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" loading={pending}>
      {pending ? "Signing in…" : "Sign in"}
    </Button>
  );
}

export function SignInForm({ next }: { next?: string }) {
  const [state, action] = useActionState<FormState, FormData>(signIn, null);

  return (
    <form action={action} className="space-y-4" noValidate>
      {next && <input type="hidden" name="next" value={next} />}

      {state?.error && (
        <div
          role="alert"
          className="flex gap-2.5 rounded-[var(--radius-sm)] border border-[#eccbc7] bg-[var(--color-critical-soft)] px-3.5 py-3"
        >
          <AlertTriangle size={16} className="mt-[1px] shrink-0 text-[var(--color-critical)]" />
          <p className="text-[13px] leading-snug text-[var(--color-critical)]">{state.error}</p>
        </div>
      )}

      <Field label="Email address" error={state?.fieldErrors?.email} required>
        <Input
          name="email"
          type="email"
          autoComplete="email"
          placeholder="you@dubai.bits-pilani.ac.in"
          required
        />
      </Field>

      <Field label="Password" error={state?.fieldErrors?.password} required>
        <Input name="password" type="password" autoComplete="current-password" required />
      </Field>

      <Submit />
    </form>
  );
}
