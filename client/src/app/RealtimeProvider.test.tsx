// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, render, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RealtimeProvider, useInquiryRealtime } from "./RealtimeProvider";

const handlers = new Map<string, (...args: unknown[]) => void>();
const invoke = vi.fn(async () => undefined);
const connection = { state: "Connected", on: (name: string, callback: (...args: unknown[]) => void) => handlers.set(name, callback),
  onreconnected: vi.fn(), start: vi.fn(async () => undefined), stop: vi.fn(async () => undefined), invoke };
vi.mock("@microsoft/signalr", () => ({ HubConnectionState: { Connected: "Connected" }, HubConnectionBuilder: class {
  withUrl() { return this; } withAutomaticReconnect() { return this; } build() { return connection; }
} }));
vi.mock("./AuthProvider", () => ({ useAuth: () => ({ user: { authenticated: true, id: "student-1", roles: ["Student"] } }) }));
afterEach(() => { cleanup(); handlers.clear(); invoke.mockClear(); });

function ThreadSubscriber() { useInquiryRealtime("11111111-1111-1111-1111-111111111111"); return null; }

it("joins the authorized thread and inserts live replies without duplicate messages", async () => {
  const cache = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const id = "11111111-1111-1111-1111-111111111111";
  const key = ["student", "inquiry", id, "messages"];
  cache.setQueryData(key, { pages: [{ items: [], page: 1, pageSize: 30, total: 0 }], pageParams: [1] });
  render(<QueryClientProvider client={cache}><RealtimeProvider><ThreadSubscriber /></RealtimeProvider></QueryClientProvider>);
  await waitFor(() => expect(invoke).toHaveBeenCalledWith("JoinInquiry", id));
  const message = { id: "reply-1", body: "The office replied.", isOfficer: true, createdAtUtc: "2026-11-04T01:00:00Z" };
  handlers.get("InquiryMessage")?.(id, message);
  handlers.get("InquiryMessage")?.(id, message);
  expect(cache.getQueryData<{ pages: { items: typeof message[]; total: number }[] }>(key)?.pages[0]).toEqual({ items: [message], page: 1, pageSize: 30, total: 1 });
});
