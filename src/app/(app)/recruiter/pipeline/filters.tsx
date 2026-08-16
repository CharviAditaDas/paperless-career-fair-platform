"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, X, Star } from "lucide-react";
import { Card, Input, Select, Button } from "@/components/ui";
import { cn } from "@/lib/utils";

export function PipelineFilters({
  events,
  programs,
  statuses,
  current,
}: {
  events: { id: string; name: string }[];
  programs: string[];
  statuses: { value: string; label: string }[];
  current: {
    event: string;
    q: string;
    status: string;
    favorites: boolean;
    program: string;
    skill: string;
  };
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [q, setQ] = React.useState(current.q);
  const [skill, setSkill] = React.useState(current.skill);

  function apply(patch: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, v);
    }
    next.delete("page");
    router.push(`/recruiter/pipeline?${next.toString()}`);
  }

  const active =
    current.q || current.status || current.favorites || current.program || current.skill;

  return (
    <Card className="p-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          apply({ q: q || null, skill: skill || null });
        }}
        className="flex flex-wrap items-end gap-3"
      >
        <div className="flex-1 min-w-[200px]">
          <label htmlFor="q" className="eyebrow block mb-1.5">
            Name or code
          </label>
          <div className="relative">
            <Search
              size={15}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-faint)] pointer-events-none"
            />
            <Input
              id="q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search your pipeline"
              className="pl-9"
            />
          </div>
        </div>

        <div className="min-w-[150px]">
          <label htmlFor="skill" className="eyebrow block mb-1.5">
            Skill
          </label>
          <Input
            id="skill"
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            placeholder="e.g. Python"
          />
        </div>

        {events.length > 1 && (
          <div className="min-w-[170px]">
            <label htmlFor="event" className="eyebrow block mb-1.5">
              Fair
            </label>
            <Select
              id="event"
              value={current.event}
              onChange={(e) => apply({ event: e.target.value })}
            >
              {events.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.name}
                </option>
              ))}
            </Select>
          </div>
        )}

        <div className="min-w-[150px]">
          <label htmlFor="status" className="eyebrow block mb-1.5">
            Stage
          </label>
          <Select
            id="status"
            value={current.status}
            onChange={(e) => apply({ status: e.target.value || null })}
          >
            <option value="">All stages</option>
            {statuses.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </Select>
        </div>

        {programs.length > 0 && (
          <div className="min-w-[170px]">
            <label htmlFor="program" className="eyebrow block mb-1.5">
              Programme
            </label>
            <Select
              id="program"
              value={current.program}
              onChange={(e) => apply({ program: e.target.value || null })}
            >
              <option value="">All programmes</option>
              {programs.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </div>
        )}

        <button
          type="button"
          onClick={() => apply({ favorites: current.favorites ? null : "1" })}
          aria-pressed={current.favorites}
          className={cn(
            "h-10 px-3.5 rounded-[var(--radius-sm)] border text-[13px] font-medium inline-flex items-center gap-2 transition-colors",
            current.favorites
              ? "border-[var(--color-signal-line)] bg-[var(--color-signal-soft)] text-[var(--color-signal)]"
              : "border-[var(--color-line-strong)] bg-[var(--color-surface)] text-[var(--color-ink-soft)] hover:bg-[var(--color-sunken)]",
          )}
        >
          <Star size={14} className={cn(current.favorites && "fill-[var(--color-signal)]")} />
          Favourites
        </button>

        <Button type="submit" variant="secondary">
          Apply
        </Button>

        {active && (
          <button
            type="button"
            onClick={() => {
              setQ("");
              setSkill("");
              router.push("/recruiter/pipeline");
            }}
            className="h-10 px-2.5 text-[13px] text-[var(--color-muted)] hover:text-[var(--color-ink)] inline-flex items-center gap-1.5"
          >
            <X size={14} />
            Clear
          </button>
        )}
      </form>
    </Card>
  );
}
