import { describe, expect, it } from "vitest";
import { compareScholarshipDeadlines } from "./scholarship-order";
describe("deadline ordering", () => {
  it("puts the nearest open intake first and closed dates last", () => {
    const now = new Date("2026-11-03T08:00:00Z");
    const items = [
      { name: "Expired", deadlineAt: "2026-09-17T15:59:00Z" },
      { name: "Later", deadlineAt: "2026-11-20T15:59:00Z" },
      { name: "Unknown", deadlineAt: null },
      { name: "Soon", deadlineAt: "2026-11-06T15:59:00Z" },
      { name: "Today", deadlineAt: "2026-11-02T23:00:00Z" },
    ];
    expect(items.sort((a,b)=>compareScholarshipDeadlines(a,b,now)).map(item=>item.name)).toEqual(["Today","Soon","Later","Unknown","Expired"]);
  });
});
