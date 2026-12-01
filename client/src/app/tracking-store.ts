export type TrackingStage = "preparing" | "submitted" | "waiting" | "approved";

export type TrackingRecord = {
  stage: TrackingStage;
  changedAt: string;
};

export type TrackingMap = Readonly<Record<string, TrackingRecord>>;

export const TRACKING_STORAGE_KEY = "scholarhub-demo-tracking-v1";
export const LEGACY_BOOKMARK_STORAGE_KEY = "scholarhub-demo-saved-v1";

export const trackingStageLabels: Record<TrackingStage, string> = {
  preparing: "Preparing",
  submitted: "Submitted",
  waiting: "Waiting",
  approved: "Approved",
};

export function isTrackingStage(value: unknown): value is TrackingStage {
  return value === "preparing" || value === "submitted" || value === "waiting" || value === "approved";
}

export function parseTrackingRecords(raw: string | null): TrackingMap {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return {};
    const result: Record<string, TrackingRecord> = {};
    for (const [id, entry] of Object.entries(parsed)) {
      if (!id || typeof entry !== "object" || entry === null) continue;
      const rawStage: unknown = Reflect.get(entry, "stage");
      const stage = rawStage === "interested" ? "preparing" : rawStage;
      const changedAt: unknown = Reflect.get(entry, "changedAt");
      if (isTrackingStage(stage) && typeof changedAt === "string" && !Number.isNaN(Date.parse(changedAt))) {
        Object.defineProperty(result, id, {
          value: { stage, changedAt }, enumerable: true, configurable: true, writable: true,
        });
      }
    }
    return result;
  } catch {
    return {};
  }
}

/** One-time import of the old bookmark list. Existing tracking progress always wins. */
export function mergeLegacyBookmarks(
  tracked: TrackingMap,
  legacyRaw: string | null,
  changedAt: string,
): TrackingMap {
  if (!legacyRaw) return tracked;
  try {
    const parsed: unknown = JSON.parse(legacyRaw);
    if (!Array.isArray(parsed)) return tracked;
    const result: Record<string, TrackingRecord> = { ...tracked };
    for (const id of parsed) {
      if (typeof id !== "string" || !id.trim() || Object.hasOwn(result, id)) continue;
      Object.defineProperty(result, id, {
        value: { stage: "preparing", changedAt }, enumerable: true, configurable: true, writable: true,
      });
    }
    return result;
  } catch {
    return tracked;
  }
}
