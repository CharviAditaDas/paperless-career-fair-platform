"use client";

import * as React from "react";
import { Star, Lock, Trash2, Send } from "lucide-react";
import { Button, Card, CardHeader, Textarea, Badge, Spinner } from "@/components/ui";
import { STATUS_META, STATUS_ORDER } from "@/lib/status";
import type { InteractionStatus } from "@/db/schema";
import { useToast } from "@/components/toast";
import { relativeTime, cn } from "@/lib/utils";

type Note = { id: string; body: string; createdAt: string };

export function CandidateActions({
  interactionId,
  initialStatus,
  initialFavorite,
  initialNotes,
  candidateName,
}: {
  interactionId: string;
  initialStatus: InteractionStatus;
  initialFavorite: boolean;
  initialNotes: Note[];
  candidateName: string;
}) {
  const toast = useToast();
  const [status, setStatus] = React.useState(initialStatus);
  const [favorite, setFavorite] = React.useState(initialFavorite);
  const [notes, setNotes] = React.useState<Note[]>(initialNotes);
  const [draft, setDraft] = React.useState("");
  const [pending, setPending] = React.useState<"favorite" | "status" | "note" | null>(null);

  async function patch(payload: { status?: InteractionStatus; isFavorite?: boolean }) {
    const res = await fetch("/api/interactions", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ interactionId, ...payload }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) {
      throw new Error(data.message ?? "That change didn't save. Try once more.");
    }
    return data as { status: InteractionStatus; isFavorite: boolean };
  }

  async function toggleFavorite() {
    const next = !favorite;
    setFavorite(next); // optimistic — the booth shouldn't wait on a round trip
    setPending("favorite");
    try {
      await patch({ isFavorite: next });
      toast(next ? `${candidateName} added to favourites` : `${candidateName} removed from favourites`);
    } catch (e) {
      setFavorite(!next);
      toast(e instanceof Error ? e.message : "Couldn't update favourites", "error");
    } finally {
      setPending(null);
    }
  }

  async function changeStatus(next: InteractionStatus) {
    if (next === status) return;
    const previous = status;
    setStatus(next);
    setPending("status");
    try {
      await patch({ status: next });
      toast(`Marked as ${STATUS_META[next].label.toLowerCase()}`);
    } catch (e) {
      setStatus(previous);
      toast(e instanceof Error ? e.message : "Couldn't update status", "error");
    } finally {
      setPending(null);
    }
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault();
    const body = draft.trim();
    if (!body) return;
    setPending("note");
    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ interactionId, body }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) throw new Error(data.message ?? "That note didn't save.");
      setNotes((n) => [data.note, ...n]);
      setDraft("");
      toast("Note saved");
    } catch (err) {
      toast(err instanceof Error ? err.message : "Couldn't save that note", "error");
    } finally {
      setPending(null);
    }
  }

  async function removeNote(noteId: string) {
    const snapshot = notes;
    setNotes((n) => n.filter((x) => x.id !== noteId));
    try {
      const res = await fetch("/api/notes", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ noteId }),
      });
      if (!res.ok) throw new Error();
      toast("Note removed");
    } catch {
      setNotes(snapshot);
      toast("Couldn't remove that note", "error");
    }
  }

  return (
    <>
      <Card>
        <CardHeader
          title="Your assessment"
          description="Visible to your company only."
          action={<Badge tone={STATUS_META[status].tone}>{STATUS_META[status].label}</Badge>}
        />
        <div className="px-5 py-4 space-y-4">
          <Button
            variant={favorite ? "signal" : "secondary"}
            className="w-full"
            onClick={toggleFavorite}
            loading={pending === "favorite"}
            aria-pressed={favorite}
          >
            <Star
              size={15}
              className={cn(favorite && "fill-[var(--color-signal)]")}
            />
            {favorite ? "Favourited" : "Add to favourites"}
          </Button>

          <div>
            <p className="eyebrow mb-2.5">Pipeline stage</p>
            <div className="grid grid-cols-2 gap-1.5">
              {STATUS_ORDER.map((s) => {
                const active = s === status;
                return (
                  <button
                    key={s}
                    onClick={() => changeStatus(s)}
                    disabled={pending === "status"}
                    aria-pressed={active}
                    className={cn(
                      "rounded-[var(--radius-sm)] border px-2.5 py-2 text-[12.5px] font-medium text-left transition-colors disabled:opacity-60",
                      active
                        ? "border-[var(--color-brand)] bg-[var(--color-brand-soft)] text-[var(--color-brand)]"
                        : "border-[var(--color-line-strong)] bg-[var(--color-surface)] text-[var(--color-ink-soft)] hover:bg-[var(--color-sunken)]",
                    )}
                  >
                    {STATUS_META[s].label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2.5 text-[12px] text-[var(--color-faint)]">
              {STATUS_META[status].description}
            </p>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Recruiter notes"
          description={`${notes.length} note${notes.length === 1 ? "" : "s"}`}
          action={
            <span className="flex items-center gap-1 text-[11px] text-[var(--color-muted)]">
              <Lock size={11} /> Private
            </span>
          }
        />
        <form onSubmit={addNote} className="px-5 py-4 border-b border-[var(--color-line)]">
          <Textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`What stood out about ${candidateName}? Strengths, role fit, follow-up needed…`}
            maxLength={2000}
            rows={3}
            aria-label="New recruiter note"
          />
          <div className="mt-2.5 flex items-center justify-between gap-3">
            <span className="numeric text-[11px] text-[var(--color-faint)]">
              {draft.length}/2000
            </span>
            <Button
              type="submit"
              size="sm"
              disabled={!draft.trim() || pending === "note"}
              loading={pending === "note"}
            >
              {pending !== "note" && <Send size={13} />}
              Save note
            </Button>
          </div>
        </form>

        <div className="max-h-[320px] overflow-y-auto scroll-slim">
          {notes.length === 0 ? (
            <p className="px-5 py-6 text-[13px] text-[var(--color-muted)] text-center">
              Nothing recorded yet. Notes here stay with your company and are never shown to the
              candidate.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--color-line)]">
              {notes.map((n) => (
                <li key={n.id} className="px-5 py-3.5 group">
                  <p className="text-[13px] leading-relaxed text-[var(--color-ink-soft)] whitespace-pre-line">
                    {n.body}
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[11.5px] text-[var(--color-faint)]">
                      {relativeTime(n.createdAt)}
                    </span>
                    <button
                      onClick={() => removeNote(n.id)}
                      className="text-[var(--color-faint)] hover:text-[var(--color-critical)] opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity"
                      aria-label="Remove note"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
    </>
  );
}
