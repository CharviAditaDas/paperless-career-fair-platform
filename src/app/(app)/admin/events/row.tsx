"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin, CalendarDays, Users, Building2, Activity } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui";
import { useToast } from "@/components/toast";
import { updateEventStatus } from "@/app/actions/admin";
import { formatDate, formatTime, pct } from "@/lib/utils";

export function EventRow({
  event,
}: {
  event: {
    id: string;
    name: string;
    venue: string;
    startsAt: string;
    endsAt: string;
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
    capacity: number | null;
    registered: number;
    checkedIn: number;
    employerCount: number;
    interactions: number;
  };
}) {
  const toast = useToast();
  const router = useRouter();
  const [busy, setBusy] = React.useState<string | null>(null);

  async function setStatus(status: "DRAFT" | "PUBLISHED" | "ARCHIVED") {
    setBusy(status);
    const res = await updateEventStatus(event.id, status);
    if (res?.error) toast(res.error, "error");
    else if (res?.message) toast(res.message);
    setBusy(null);
    router.refresh();
  }

  const tone =
    event.status === "PUBLISHED" ? "positive" : event.status === "DRAFT" ? "caution" : "neutral";

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex flex-col lg:flex-row gap-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href={`/admin/events/${event.id}`}
              className="text-[17px] font-semibold tracking-[-0.02em] hover:text-[var(--color-brand)] transition-colors"
            >
              {event.name}
            </Link>
            <Badge tone={tone}>
              {event.status === "PUBLISHED" ? "Published" : event.status === "DRAFT" ? "Draft" : "Archived"}
            </Badge>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-[var(--color-muted)]">
            <span className="flex items-center gap-1.5">
              <CalendarDays size={14} />
              {formatDate(event.startsAt)} · {formatTime(event.startsAt)}–{formatTime(event.endsAt)}
            </span>
            <span className="flex items-center gap-1.5">
              <MapPin size={14} />
              {event.venue}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-x-7 gap-y-3">
            {[
              { icon: <Users size={13} />, label: "Registered", value: event.registered, sub: event.capacity ? `of ${event.capacity}` : undefined },
              { icon: <Activity size={13} />, label: "Checked in", value: event.checkedIn, sub: `${pct(event.checkedIn, event.registered)}%` },
              { icon: <Building2 size={13} />, label: "Employers", value: event.employerCount },
              { icon: <Activity size={13} />, label: "Interactions", value: event.interactions },
            ].map((m) => (
              <div key={m.label}>
                <p className="eyebrow flex items-center gap-1.5">{m.label}</p>
                <p className="numeric mt-1 text-[18px] font-semibold tracking-[-0.02em]">
                  {m.value}
                  {m.sub && (
                    <span className="ml-1.5 text-[12px] font-normal text-[var(--color-faint)]">
                      {m.sub}
                    </span>
                  )}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:w-[200px] shrink-0 flex lg:flex-col gap-2 lg:border-l lg:border-[var(--color-line)] lg:pl-5">
          <Link
            href={`/admin/events/${event.id}`}
            className="flex-1 lg:flex-none inline-flex items-center justify-center h-9 px-3 rounded-[var(--radius-sm)] border border-[var(--color-line-strong)] bg-[var(--color-surface)] text-[13px] font-medium hover:bg-[var(--color-sunken)]"
          >
            Manage fair
          </Link>
          {event.status !== "PUBLISHED" && (
            <Button size="sm" loading={busy === "PUBLISHED"} onClick={() => setStatus("PUBLISHED")}>
              Publish
            </Button>
          )}
          {event.status === "PUBLISHED" && (
            <Button
              size="sm"
              variant="secondary"
              loading={busy === "DRAFT"}
              onClick={() => setStatus("DRAFT")}
            >
              Unpublish
            </Button>
          )}
          {event.status !== "ARCHIVED" && (
            <Button
              size="sm"
              variant="ghost"
              loading={busy === "ARCHIVED"}
              onClick={() => setStatus("ARCHIVED")}
            >
              Archive
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
