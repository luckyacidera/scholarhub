// @vitest-environment jsdom
import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Routes, Route } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StudentQuestionsPage } from "./StudentQuestionsPage";
import { apiRequest } from "../../../lib/api/client";
vi.mock("../../../app/AuthProvider", () => ({ useAuth: () => ({ user: { authenticated: true, roles: ["Student"] }, loading: false }) }));
vi.mock("../../../lib/api/client", () => ({ apiRequest: vi.fn() }));
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function() { this.open = true; };
  HTMLDialogElement.prototype.close = function() { this.open = false; };
});
afterEach(() => { cleanup(); vi.clearAllMocks(); });
it("lets a student choose a named scholarship and submit a question without entering database IDs", async () => {
  const id = "b206a74d-99f2-43ca-ae3c-a34c11c4e2a0";
  vi.mocked(apiRequest).mockImplementation(async (path, options) => {
    if (options?.method === "POST") return {id:"created-inquiry"} as never;
    return { items: path.startsWith("/scholarships") ? [{ id, name: "Enrollment scholarship" }] : [], page: 1, pageSize: 10, total: 0 } as never;
  });
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={["/app/questions?compose=1"]}><Routes><Route path="/app/questions" element={<StudentQuestionsPage/>}/><Route path="/app/questions/:id" element={<h1>Inquiry thread</h1>}/></Routes></MemoryRouter></QueryClientProvider>);
  fireEvent.focus(screen.getByRole("combobox", { name: "Scholarship" }));
  fireEvent.click(await screen.findByRole("option", { name: "Enrollment scholarship" }));
  fireEvent.change(screen.getByLabelText("Subject"), { target: { value: "Enrollment evidence" } });
  fireEvent.change(screen.getByLabelText("Question"), { target: { value: "Which certificate should I request?" } });
  fireEvent.click(screen.getByRole("button", { name: "Send question" }));
  await waitFor(() => expect(apiRequest).toHaveBeenCalledWith("/questions", { method: "POST", body: JSON.stringify({ scholarshipId: id, subject: "Enrollment evidence", message: "Which certificate should I request?" }) }));
  expect(await screen.findByRole("heading",{name:"Inquiry thread"})).toBeTruthy();
});

it("preselects the scholarship from the details panel after the modal options load", async () => {
  const id = "b206a74d-99f2-43ca-ae3c-a34c11c4e2a0";
  vi.mocked(apiRequest).mockImplementation(async path => ({ items: path.startsWith("/scholarships") ? [{ id, name: "Linked scholarship" }] : [], page: 1, pageSize: 10, total: 0 }) as never);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[`/app/questions?compose=1&scholarshipId=${id}`]}><StudentQuestionsPage/></MemoryRouter></QueryClientProvider>);
  await waitFor(() => expect((screen.getByRole("combobox", { name: "Scholarship" }) as HTMLInputElement).value).toBe("Linked scholarship"));
  expect(screen.getByRole("dialog", { name: "Ask the scholarship office" })).toBeTruthy();
});

it("filters mobile inquiry rows by status while keeping counts from the server", async () => {
  const pending = { id: "11111111-1111-1111-1111-111111111111", scholarshipId: "scholarship", scholarshipName: "Pending scholarship", subject: "Question", message: "Hello", status: "Open", reply: null, createdAtUtc: "2026-11-03T00:00:00Z", repliedAtUtc: null };
  const answered = { ...pending, id: "22222222-2222-2222-2222-222222222222", scholarshipName: "Answered scholarship", status: "Answered" };
  vi.mocked(apiRequest).mockImplementation(async path => {
    if (path === "/questions/counts") return { all: 2, pending: 1, answered: 1 } as never;
    const items = path.includes("status=answered") ? [answered] : path.includes("status=pending") ? [pending] : [pending, answered];
    return { items, page: 1, pageSize: 10, total: items.length } as never;
  });
  render(<QueryClientProvider client={new QueryClient()}><MemoryRouter initialEntries={["/app/questions"]}><StudentQuestionsPage/></MemoryRouter></QueryClientProvider>);
  expect((await screen.findAllByText("Pending scholarship")).length).toBeGreaterThan(0);
  expect(screen.getByRole("button", { name: /Answered\s*1/ })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /Answered\s*1/ }));
  await waitFor(() => expect(apiRequest).toHaveBeenCalledWith("/questions?status=answered&page=1&pageSize=10"));
  expect((await screen.findAllByText("Answered scholarship")).length).toBeGreaterThan(0);
  expect(screen.queryByText("Pending scholarship")).toBeNull();
});

