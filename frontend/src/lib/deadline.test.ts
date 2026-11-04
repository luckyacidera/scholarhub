import { describe, expect, it } from "vitest";
import { deadlineCopy, deadlineState } from "./deadline";

const now = new Date("2026-11-02T12:00:00+08:00");
function inDays(days: number): string {
  return new Date(now.getTime() + days * 86_400_000).toISOString();
}
describe("deadline urgency thresholds in Manila", () => {
  it("colors 14+ days green", () => { expect(deadlineState(inDays(14), now)).toBe("open"); expect(deadlineCopy(inDays(14), now)).toBe("Closes in 14 days"); });
  it("colors 6-13 days yellow", () => { expect(deadlineState(inDays(13), now)).toBe("soon"); expect(deadlineState(inDays(6), now)).toBe("soon"); });
  it("colors 0-5 days red", () => { expect(deadlineState(inDays(5), now)).toBe("urgent"); expect(deadlineCopy(inDays(0), now)).toBe("Closes today"); });
  it("shows closed for expired and neutral when unknown", () => { expect(deadlineState(inDays(-1), now)).toBe("closed"); expect(deadlineState(null, now)).toBe("unknown"); });
  it("uses Asia/Manila calendar boundaries", () => {
    expect(deadlineState("2026-11-16T00:01:00+08:00", new Date("2026-11-02T23:55:00+08:00"))).toBe("open");
  });
});
