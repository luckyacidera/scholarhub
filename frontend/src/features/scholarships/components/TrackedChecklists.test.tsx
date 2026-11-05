// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { TrackedChecklists } from "./TrackedChecklists";
import { apiRequest } from "../../../lib/api/client";

vi.mock("../../../app/TrackedScholarshipsProvider", () => ({ useTrackedScholarships: () => ({ tracked: { "sample-id": { stage: "preparing" } } }) }));

vi.mock("../../../lib/api/client", () => ({ apiRequest: vi.fn() }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("tracked scholarship checklists", () => {
  it("strikes through prepared documents", async () => {
    const saved: Record<string, boolean> = {};
    vi.mocked(apiRequest).mockImplementation(async (_url, options) => {
      if (options?.method === "PATCH") {
        const body = JSON.parse(String(options.body)) as { items: Record<string,boolean> };
        Object.assign(saved,body.items);
        return undefined as never;
      }
      return { ...saved } as never;
    });
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <MemoryRouter><QueryClientProvider client={client}>
        <TrackedChecklists scholarshipId="sample-id" requirements={["Transcript prepared"]} />
      </QueryClientProvider></MemoryRouter>,
    );
    const requirement = await screen.findByRole("checkbox", { name: "Documents to prepare: Transcript prepared" });
    await waitFor(() => expect((requirement as HTMLInputElement).disabled).toBe(false));
    fireEvent.click(requirement);
    await waitFor(() => expect(screen.getByText("Transcript prepared").className).toContain("line-through"));
    await waitFor(() => expect(saved["Transcript prepared"]).toBe(true));
  });
});

it("keeps every checkbox responsive while batching rapid changes into one background request", async () => {
  let release: (() => void) | undefined;
  const blocked = new Promise<void>(resolve => { release = resolve; });
  vi.mocked(apiRequest).mockImplementation(async (_url, options) => {
    if (options?.method === "PATCH") { await blocked; return undefined as never; }
    return {} as never;
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<MemoryRouter><QueryClientProvider client={client}><TrackedChecklists scholarshipId="sample-id" requirements={["Enrollment", "Income"]}/></QueryClientProvider></MemoryRouter>);
  const enrollment = await screen.findByRole("checkbox", { name: "Documents to prepare: Enrollment" });
  const income = screen.getByRole("checkbox", { name: "Documents to prepare: Income" });
  fireEvent.click(enrollment);
  await waitFor(() => expect(apiRequest).toHaveBeenCalledWith("/requirements/sample-id", { method: "PATCH", body: JSON.stringify({ items: { Enrollment: true } }) }));
  expect((income as HTMLInputElement).disabled).toBe(false); fireEvent.click(income); fireEvent.click(enrollment);
  expect((income as HTMLInputElement).checked).toBe(true); expect((enrollment as HTMLInputElement).checked).toBe(false);
  release?.();
  await waitFor(() => expect(apiRequest).toHaveBeenCalledWith("/requirements/sample-id", { method: "PATCH", body: JSON.stringify({ items: { Income: true, Enrollment: false } }) }));
});
