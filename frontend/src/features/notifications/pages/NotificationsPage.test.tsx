// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { NotificationsPage } from "./NotificationsPage";

vi.mock("../../../app/AuthProvider", () => ({ useAuth: () => ({ user: { authenticated: true }, loading: false }) }));
vi.mock("../../operations/api/use-operations", () => ({ useNotifications: () => ({ isPending: false, isError: false, data: { items: [{ id: "n1", title: "New scholarship update", body: "Requirements changed.", relatedPath: "/announcements?selected=program-1", createdAtUtc: "2026-11-03T00:00:00Z", readAtUtc: null }], total: 1 } }) }));
vi.mock("../../../lib/api/client", () => ({ apiRequest: vi.fn().mockResolvedValue(undefined) }));
afterEach(cleanup);

function Destination() { const location = useLocation(); return <output>{location.pathname + location.search}</output>; }
it("opens the related announcement when a notification row is tapped", () => {
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={["/app/notifications"]}><Routes><Route path="/app/notifications" element={<NotificationsPage/>}/><Route path="/announcements" element={<Destination/>}/></Routes></MemoryRouter></QueryClientProvider>);
  fireEvent.click(screen.getByRole("link", { name: "Open New scholarship update" }));
  expect(screen.getByText("/announcements?selected=program-1")).toBeTruthy();
});
