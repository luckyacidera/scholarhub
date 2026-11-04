import type { ScreeningStatus } from "./api/use-eligibility-screening";

export const screeningStatusCopy: Record<ScreeningStatus, { label: string; color: string }> = {
  possibleMatch: { label: "Meets checked criteria", color: "text-success" },
  possibleMismatch: { label: "Profile mismatch", color: "text-danger" },
  needsReview: { label: "Needs review", color: "text-muted" },
};
