// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AdminPage } from "./AdminPage";
import { apiRequest } from "../../../lib/api/client";
vi.mock("../../../app/AuthProvider", () => ({ useAuth: () => ({ user: { id: "admin", roles: ["Admin"] } }) }));
vi.mock("../../../lib/api/client", () => ({ apiRequest: vi.fn() }));
// jsdom does not implement native dialog methods.
HTMLDialogElement.prototype.showModal = function () { this.setAttribute("open", ""); };
HTMLDialogElement.prototype.close = function () { this.removeAttribute("open"); };

afterEach(() => { cleanup(); vi.clearAllMocks(); });
describe("account management", () => {
  it("shows a kebab menu, selects rows, confirms replacement roles, and sends the secure endpoint", async () => {
    vi.mocked(apiRequest).mockImplementation(async (path) => path.startsWith("/admin/users?") ? ({ items: [{ id: "student", firstName: "Alex", lastName: "Cruz", email: "alex@example.invalid", roles: ["Student"], emailConfirmed: true, isActive: true, isLocked: false }], page: 1, pageSize: 10, total: 1 }) as never : undefined as never);
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(<QueryClientProvider client={client}><AdminPage/></QueryClientProvider>);
    const select = await screen.findByRole("checkbox", { name: "Select alex@example.invalid" }); fireEvent.click(select);
    expect(screen.getByText("1 selected · 1 accounts")).toBeTruthy();
    fireEvent.click(screen.getByLabelText("Actions for alex@example.invalid")); fireEvent.click(screen.getByRole("button", { name: "Change role" }));
    fireEvent.change(screen.getByRole("combobox", { name: /Replacement role/ }), { target: { value: "Osas" } });
    fireEvent.change(screen.getByRole("textbox", { name: /Type alex@example.invalid to confirm/ }), { target: { value: "alex@example.invalid" } });
    fireEvent.click(screen.getByRole("button", { name: "Confirm role change" }));
    await waitFor(() => expect(apiRequest).toHaveBeenCalledWith("/admin/users/student/role", { method: "PUT", body: JSON.stringify({ role: "Osas" }) }));
  });
});
