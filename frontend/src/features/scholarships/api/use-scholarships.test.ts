import { describe, expect, it } from "vitest";
import { sampleScholarships } from "../data/sample-scholarships";

function searchSamples(search: string, provider: string) {
  return sampleScholarships.filter(
    (item) =>
      (provider === "all" || item.providerKey === provider) &&
      `${item.name} ${item.provider} ${item.type}`.toLowerCase().includes(search.toLowerCase()),
  );
}

describe("sample directory filters", () => {
  it("filters by provider", () => {
    const results = searchSamples("", "owwa");
    expect(results.length).toBe(2);
    expect(results.every((item) => item.providerKey === "owwa")).toBe(true);
  });

  it("searches names without case sensitivity", () => {
    const results = searchSamples("dost", "all");
    expect(results.map((item) => item.id)).toContain("dost");
  });

  it("does not treat sample records as verified or announced", () => {
    expect(sampleScholarships.every((item) => item.verifiedAt === null && item.deadlineAt === null)).toBe(true);
  });
});
