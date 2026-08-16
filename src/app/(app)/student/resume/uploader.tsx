"use client";

import * as React from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Upload, FileText, AlertTriangle } from "lucide-react";
import { uploadResume, type ActionState } from "@/app/actions/student";
import { Button, Card, CardHeader } from "@/components/ui";
import { useToast } from "@/components/toast";
import { cn } from "@/lib/utils";

function SubmitButton({ disabled }: { disabled: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full" loading={pending} disabled={disabled && !pending}>
      {!pending && <Upload size={15} />}
      {pending ? "Uploading…" : "Upload résumé"}
    </Button>
  );
}

export function ResumeUploader({ hasExisting }: { hasExisting: boolean }) {
  const toast = useToast();
  const [state, action] = useActionState<ActionState, FormData>(uploadResume, null);
  const [file, setFile] = React.useState<File | null>(null);
  const [dragging, setDragging] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (state?.ok) {
      toast(state.message ?? "Résumé uploaded");
      setFile(null);
      if (inputRef.current) inputRef.current.value = "";
    }
  }, [state, toast]);

  return (
    <Card>
      <CardHeader
        title={hasExisting ? "Replace your résumé" : "Upload your résumé"}
        description="PDF only, up to 5 MB."
      />
      <form action={action} className="px-5 py-5">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped && inputRef.current) {
              const dt = new DataTransfer();
              dt.items.add(dropped);
              inputRef.current.files = dt.files;
              setFile(dropped);
            }
          }}
          onClick={() => inputRef.current?.click()}
          className={cn(
            "rounded-[var(--radius-md)] border border-dashed px-5 py-9 text-center cursor-pointer transition-colors",
            dragging
              ? "border-[var(--color-brand)] bg-[var(--color-brand-soft)]"
              : "border-[var(--color-line-strong)] hover:bg-[var(--color-canvas)]",
          )}
        >
          <span className="mx-auto mb-3 grid h-11 w-11 place-items-center rounded-[var(--radius-sm)] bg-[var(--color-sunken)] text-[var(--color-muted)]">
            {file ? <FileText size={19} /> : <Upload size={19} />}
          </span>
          {file ? (
            <>
              <p className="text-[14px] font-medium">{file.name}</p>
              <p className="mt-1 text-[12.5px] text-[var(--color-muted)] numeric">
                {Math.round(file.size / 1024)} KB — ready to upload
              </p>
            </>
          ) : (
            <>
              <p className="text-[14px] font-medium">Drop your PDF here</p>
              <p className="mt-1 text-[12.5px] text-[var(--color-muted)]">or click to browse</p>
            </>
          )}
        </div>

        <input
          ref={inputRef}
          type="file"
          name="resume"
          accept="application/pdf"
          className="sr-only"
          aria-label="Résumé PDF"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />

        {state?.error && (
          <div
            role="alert"
            className="mt-4 flex gap-2.5 rounded-[var(--radius-sm)] border border-[#eccbc7] bg-[var(--color-critical-soft)] px-3.5 py-3"
          >
            <AlertTriangle size={16} className="mt-[1px] shrink-0 text-[var(--color-critical)]" />
            <p className="text-[13px] leading-snug text-[var(--color-critical)]">{state.error}</p>
          </div>
        )}

        <div className="mt-4">
          <SubmitButton disabled={!file} />
        </div>

        <p className="mt-3 text-[11.5px] leading-relaxed text-[var(--color-faint)]">
          Your résumé is never served from a public link. Every download is checked against who is
          asking and recorded in the audit trail.
        </p>
      </form>
    </Card>
  );
}
