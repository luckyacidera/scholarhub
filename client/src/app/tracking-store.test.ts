import { describe, expect, it } from "vitest";
import { isTrackingStage, mergeLegacyBookmarks, parseTrackingRecords } from "./tracking-store";

describe("tracking store", () => {
  it("supports all four progress statuses and upgrades old Interested records", () => {
    for (const stage of ["preparing","submitted","waiting","approved"]) expect(isTrackingStage(stage)).toBe(true);
    expect(parseTrackingRecords(JSON.stringify({tes:{stage:"interested",changedAt:"2026-11-03T00:00:00Z"}})).tes?.stage).toBe("preparing");
  });
  it("rejects invalid stages and malformed records", () => {
    expect(isTrackingStage("unknown")).toBe(false);
    expect(parseTrackingRecords("invalid JSON")).toEqual({});
    expect(parseTrackingRecords(JSON.stringify({ tes: { stage: "unknown", changedAt: "2026-10-30T00:00:00Z" } }))).toEqual({});
  });

  it("keeps valid, self-reported tracking entries", () => {
    const stamp = "2026-11-02T00:00:00.000Z";
    expect(parseTrackingRecords(JSON.stringify({ tes: { stage: "preparing", changedAt: stamp }, other: { stage: "bad", changedAt: stamp } }))).toEqual({ tes: { stage: "preparing", changedAt: stamp } });
  });

  it("migrates saved bookmarks to Preparing and preserves existing tracking stages", () => {
    const stamp = "2026-11-02T00:00:00.000Z";
    const tracked = { tes: { stage: "preparing" as const, changedAt: "2026-10-30T00:00:00.000Z" } };
    expect(mergeLegacyBookmarks(tracked, '["tes", "dost", "dost", 42, ""]', stamp)).toEqual({
      tes: tracked.tes,
      dost: { stage: "preparing", changedAt: stamp },
    });
  });

  it("ignores invalid legacy bookmark data", () => {
    const tracked = { tes: { stage: "submitted" as const, changedAt: "2026-10-30T00:00:00.000Z" } };
    expect(mergeLegacyBookmarks(tracked, '{"foo": true}', "2026-11-02T00:00:00.000Z")).toEqual(tracked);
    expect(mergeLegacyBookmarks(tracked, "broken", "2026-11-02T00:00:00.000Z")).toEqual(tracked);
  });
});
