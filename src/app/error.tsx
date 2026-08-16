"use client";

import { Button } from "@/components/ui";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-dvh grid place-items-center px-5">
      <div className="w-full max-w-[440px] text-center">
        <p className="eyebrow">Something went wrong</p>
        <h1 className="mt-3 text-[24px] font-semibold tracking-[-0.03em]">
          We couldn&rsquo;t load this screen
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-[var(--color-muted)]">
          The request didn&rsquo;t complete. Try again — if it keeps happening, tell the Career
          Services desk which page you were on.
        </p>
        <div className="mt-7">
          <Button onClick={reset}>Try again</Button>
        </div>
      </div>
    </div>
  );
}
