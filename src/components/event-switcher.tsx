"use client";

import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Select } from "@/components/ui";

export function EventSwitcher({
  events,
  current,
}: {
  events: { id: string; name: string }[];
  current: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();

  if (events.length <= 1) return null;

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="event-switcher" className="eyebrow">
        Fair
      </label>
      <Select
        id="event-switcher"
        value={current}
        className="w-auto min-w-[200px]"
        onChange={(e) => {
          const next = new URLSearchParams(params.toString());
          next.set("event", e.target.value);
          router.push(`${pathname}?${next.toString()}`);
        }}
      >
        {events.map((e) => (
          <option key={e.id} value={e.id}>
            {e.name}
          </option>
        ))}
      </Select>
    </div>
  );
}
