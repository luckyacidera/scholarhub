// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NotificationPopover } from "./NotificationPopover";
import { apiRequest } from "../lib/api/client";
vi.mock("../lib/api/client", () => ({ apiRequest: vi.fn() }));
vi.mock("../features/operations/api/use-operations", () => ({ useUnreadCount: () => ({ data: 2 }) }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });
function Location() { const location=useLocation(); return <output>{location.pathname+location.search}</output>; }
it("opens a lazy-loaded preview without navigating; See all opens the notifications page", async () => {
  vi.mocked(apiRequest).mockResolvedValue({ items: [{ id: "notice", title: "Office reply", body: "Your inquiry was answered.", createdAtUtc: "2026-11-03T00:00:00Z", readAtUtc: null }], total: 1 } as never);
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={["/scholarships"]}><NotificationPopover/><Location/></MemoryRouter></QueryClientProvider>);
  expect(apiRequest).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Notifications, 2 unread" }));
  expect(await screen.findByText("Office reply")).toBeTruthy();
  expect(screen.getByText("/scholarships")).toBeTruthy();
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("region", { name: "Recent notifications" })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Notifications, 2 unread" }));
  fireEvent.click(screen.getByRole("link", { name: "See all notifications" }));
  expect(screen.getByText("/app/notifications")).toBeTruthy();
});

it("shows clearly labeled sample notifications when a development account has none", async () => {
  vi.mocked(apiRequest).mockResolvedValue({ items: [], total: 0 } as never);
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><NotificationPopover/></MemoryRouter></QueryClientProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Notifications, 2 unread" }));
  expect(await screen.findByText("Sample notifications for layout preview")).toBeTruthy();
  expect(screen.getByText("Preview · Scholarship deadline approaching")).toBeTruthy();
});

it("opens an announcement notification's related scholarship", async () => {
  vi.mocked(apiRequest).mockResolvedValue({ items: [{ id: "notice", title: "Scholarship update", body: "New announcement.", relatedPath: "/announcements?selected=scholarship-1", createdAtUtc: "2026-11-03T00:00:00Z", readAtUtc: null }], total: 1 } as never);
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={["/app/dashboard"]}><NotificationPopover/><Location/></MemoryRouter></QueryClientProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Notifications, 2 unread" }));
  fireEvent.click(await screen.findByRole("link", { name: /Scholarship update/ }));
  expect(screen.getByText("/announcements?selected=scholarship-1")).toBeTruthy();
});
