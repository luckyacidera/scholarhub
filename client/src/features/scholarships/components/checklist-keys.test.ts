import { describe, expect, it } from "vitest";
import { eligibilityKey, requirementKey } from "./checklist-keys";

describe("tracked checklist keys", () => {
  it("namespaces eligibility separately from requirements", () => {
    expect(eligibilityKey("Current enrollment")).toBe("eligibility:Current enrollment");
    expect(requirementKey("Current enrollment")).toBe("Current enrollment");
  });
  it("keeps legacy requirement keys so existing progress remains visible", () => {
    expect(requirementKey("Official school records")).toBe("Official school records");
  });
});
