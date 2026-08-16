import { LinkButton } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="min-h-dvh grid place-items-center px-5">
      <div className="w-full max-w-[420px] text-center">
        <p className="eyebrow">Error 404</p>
        <h1 className="mt-3 text-[24px] font-semibold tracking-[-0.03em]">
          This page isn&rsquo;t here
        </h1>
        <p className="mt-3 text-[14px] leading-relaxed text-[var(--color-muted)]">
          The link may be out of date, or the record may have been archived after the event closed.
        </p>
        <div className="mt-7">
          <LinkButton href="/">Back to start</LinkButton>
        </div>
      </div>
    </div>
  );
}
