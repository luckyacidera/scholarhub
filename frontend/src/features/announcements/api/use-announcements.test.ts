import { describe, expect, it } from "vitest";
import { sampleAnnouncements } from "../data/sample-announcements";

describe("sample announcement fixtures", () => {
  it("does not claim that an example was published or verified", () => {
    expect(sampleAnnouncements.length).toBeGreaterThan(0);
    expect(sampleAnnouncements.every((item) => item.publishedAt === null && item.verifiedAt === null)).toBe(true);
    expect(sampleAnnouncements.every((item) => item.officialUrl.startsWith("https://"))).toBe(true);
  });
  it("provides a source and actionable clarification questions for each example", () => {
    expect(sampleAnnouncements.every((item) => item.toConfirm.length > 0 && item.suggestedActions.length > 0)).toBe(true);
  });
});
