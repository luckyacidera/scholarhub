import { expect, it } from "vitest";
import { notificationDestination } from "./notification-destination";

it("accepts related scholarship and inquiry paths without allowing external destinations", () => {
  expect(notificationDestination("/announcements?selected=program-1")).toBe("/announcements?selected=program-1");
  expect(notificationDestination("/app/questions/question-1")).toBe("/app/questions/question-1");
  expect(notificationDestination("https://example.com")).toBe("/app/notifications");
  expect(notificationDestination("//example.com")).toBe("/app/notifications");
});
