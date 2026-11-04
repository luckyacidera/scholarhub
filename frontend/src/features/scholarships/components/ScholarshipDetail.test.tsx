// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ScholarshipDetail } from "./ScholarshipDetail";
import { ResultRow } from "../../eligibility/components/ResultRow";
import type { Scholarship } from "../types";
import type { ScreeningItem } from "../../eligibility/api/use-eligibility-screening";

vi.mock("../../../lib/api/client", () => ({ apiRequest: vi.fn(async (path: string) => path.startsWith("/requirements/") ? {} : { items: [] }) }));
vi.mock("../../../components/TrackingControls", () => ({ TrackingControls: () => <button>Track scholarship</button> }));
afterEach(cleanup);

it("shares the public scholarship URL as a QR code and copied link", async () => {
  HTMLDialogElement.prototype.showModal = function () { this.open = true; };
  HTMLDialogElement.prototype.close = function () { this.open = false; };
  const scholarship: Scholarship = { id: "one", name: "Test scholarship", provider: "Test provider", providerKey: "ched", type: "Government", audience: "general", description: "Test program", officialUrl: "https://example.test", sourceDomain: "example.test", deadlineAt: null, verifiedAt: null, lastUpdatedAt: null, eligibilityToConfirm: [], sampleDocuments: [] };
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText } });
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><ScholarshipDetail scholarship={scholarship} publicView onBack={() => {}}/></MemoryRouter></QueryClientProvider>);
  fireEvent.click(screen.getByRole("button", { name: "Share Test scholarship" }));
  const url = `${window.location.origin}/scholarships?selected=one`;
  expect(screen.getByRole("img", { name: "QR code for Test scholarship" }).querySelector("svg")).toBeTruthy();
  expect((screen.getByRole("textbox", { name: "Scholarship link" }) as HTMLInputElement).value).toBe(url);
  fireEvent.click(screen.getByRole("button", { name: "Copy link" }));
  await waitFor(() => expect(writeText).toHaveBeenCalledWith(url));
  expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy();
});

it("shows the eligibility checker's result with one interactive checklist in Browse details", async () => {
  const assessment: ScreeningItem = { scholarshipId: "one", name: "Test scholarship", provider: "Test provider", officialUrl: "https://example.test", status: "needsReview", reasons: ["Confirm current enrollment."], criteriaSource: "Official program criteria", checks: [] };
  const scholarship: Scholarship = { id: "one", name: assessment.name, provider: assessment.provider, providerKey: "ched", type: "Government", audience: "general", description: "Test program", officialUrl: assessment.officialUrl, sourceDomain: "example.test", deadlineAt: null, verifiedAt: null, lastUpdatedAt: null, eligibilityToConfirm: ["Enrollment confirmed"], sampleDocuments: [] };
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><ResultRow item={assessment}/><ScholarshipDetail scholarship={scholarship} assessment={assessment} screeningDisclaimer="Provider decides final eligibility." onBack={() => {}}/></MemoryRouter></QueryClientProvider>);
  expect(await screen.findByRole("heading", { name: "Eligibility checklist" })).toBeTruthy();
  expect(screen.getAllByText("Needs review")).toHaveLength(2);
  expect(screen.getAllByText("Confirm current enrollment.")).toHaveLength(2);
  expect(screen.getAllByText("Criteria: Official program criteria")).toHaveLength(2);
  expect(screen.getByText("Provider decides final eligibility.")).toBeTruthy();
  expect(await screen.findByRole("checkbox", { name: "Eligibility checklist: Enrollment confirmed" })).toBeTruthy();
  expect(screen.queryByRole("heading", { name: "Eligibility screening" })).toBeNull();
});

it("shows public details without eligibility controls and links tracking to sign-in", () => {
  const scholarship: Scholarship = { id: "one", name: "Test scholarship", provider: "Test provider", providerKey: "ched", type: "Government", audience: "general", description: "Test program", officialUrl: "https://example.test", sourceDomain: "example.test", deadlineAt: null, verifiedAt: null, lastUpdatedAt: null, eligibilityToConfirm: ["One criterion"], sampleDocuments: ["One document"] };
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter><ScholarshipDetail scholarship={scholarship} publicView onBack={() => {}}/></MemoryRouter></QueryClientProvider>);
  expect(screen.getByRole("link", { name: "Sign in to track and check" }).getAttribute("href")).toBe("/login?returnTo=%2Fscholarships%3Fselected%3Done");
  expect(screen.queryByText("Eligibility screening")).toBeNull();
  expect(screen.queryByRole("heading", { name: "Eligibility checklist" })).toBeNull();
});
