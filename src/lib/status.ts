import type { InteractionStatus } from "@/db/schema";
import type { BadgeTone } from "@/components/ui";

/**
 * Pipeline stages live in one table so the set can be extended without
 * touching screens: add an entry here and a value to the database enum.
 */
export const STATUS_META: Record<
  InteractionStatus,
  { label: string; tone: BadgeTone; order: number; description: string }
> = {
  VIEWED: { label: "Viewed", tone: "neutral", order: 1, description: "Profile opened at the booth" },
  INTERESTED: { label: "Interested", tone: "info", order: 2, description: "Worth a second look" },
  SHORTLISTED: { label: "Shortlisted", tone: "brand", order: 3, description: "In the hiring shortlist" },
  INTERVIEW: { label: "Interview", tone: "signal", order: 4, description: "Interview scheduled or held" },
  FOLLOW_UP: { label: "Follow-up", tone: "caution", order: 5, description: "Needs a post-fair action" },
  OFFER: { label: "Offer", tone: "positive", order: 6, description: "Offer extended" },
  HIRED: { label: "Hired", tone: "positive", order: 7, description: "Accepted and closed" },
  REJECTED: { label: "Not proceeding", tone: "critical", order: 8, description: "Closed without an offer" },
};

export const STATUS_ORDER = (Object.keys(STATUS_META) as InteractionStatus[]).sort(
  (a, b) => STATUS_META[a].order - STATUS_META[b].order,
);

export function statusLabel(s: InteractionStatus) {
  return STATUS_META[s]?.label ?? s;
}
