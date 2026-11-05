// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { AppShell } from "./AppShell";

const auth = vi.hoisted(() => ({ user: null as null | { authenticated: boolean; roles: string[] }, loading: false, logout: vi.fn() }));
vi.mock("../components/NotificationPopover", () => ({ NotificationPopover: () => <button type="button">Notifications</button> }));
vi.mock("./AuthProvider", () => ({ useAuth: () => auth }));
vi.mock("./TrackedScholarshipsProvider", () => ({ useTrackedScholarships: () => ({ tracked: {}, error: "" }) }));
vi.mock("../features/operations/api/use-operations", () => ({ useUnreadCount: () => ({ data: 0 }) }));
afterEach(() => { cleanup(); auth.user = null; auth.loading = false; vi.clearAllMocks(); });

function Login() {
  const navigate = useNavigate();
  return <><h1>Login screen</h1><button onClick={() => navigate(-1)}>Back</button></>;
}
function Application() {
  return <MemoryRouter initialEntries={["/app/profile", "/app"]} initialIndex={1}>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/app/*" element={<AppShell><h1>Private content</h1></AppShell>} />
    </Routes>
  </MemoryRouter>;
}

describe("protected navigation", () => {
  it("allows signed-out visitors to open the public scholarship catalog", () => {
    render(<MemoryRouter initialEntries={["/scholarships"]}><AppShell><h1>Public scholarships</h1></AppShell></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "Public scholarships" })).toBeTruthy();
  });
  it("redirects signed-out visitors and blocks browser-back access", () => {
    render(<Application />);
    expect(screen.getByRole("heading", { name: "Login screen" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(screen.getByRole("heading", { name: "Login screen" })).toBeTruthy();
    expect(screen.queryByText("Private content")).toBeNull();
  });
  it("redirects immediately without waiting for the logout request", () => {
    auth.user = { authenticated: true, roles: ["Student"] };
    auth.logout.mockReturnValue(new Promise(() => {}));
    render(<Application />);
    fireEvent.click(screen.getByRole("button", { name: "Profile" }));
    expect(screen.getByRole("link", { name: "My Profile" }).getAttribute("href")).toBe("/app/profile");
    fireEvent.click(screen.getByRole("button", { name: "Sign Out" }));
    expect(auth.logout).toHaveBeenCalledOnce();
    expect(screen.getByRole("heading", { name: "Login screen" })).toBeTruthy();
    expect(screen.queryByText("Private content")).toBeNull();
  });
});

describe("role route isolation", () => {
  it.each([
    ["Student", "/admin/users", "/app"], ["Student", "/osas/scholarships", "/app"],
    ["Osas", "/admin/users", "/osas"], ["Admin", "/osas/scholarships", "/admin"],
    ["Osas", "/app/questions", "/osas"], ["Admin", "/scholarships", "/admin"],
  ])("redirects %s away from %s", (role, path, home) => {
    auth.user = { authenticated: true, roles: [role] };
    render(<MemoryRouter initialEntries={[path]}><Routes><Route path={path} element={<AppShell><h1>Forbidden page</h1></AppShell>}/><Route path={home} element={<h1>Correct dashboard</h1>}/></Routes></MemoryRouter>);
    expect(screen.queryByRole("heading", { name: "Forbidden page" })).toBeNull();
    expect(screen.getByRole("heading", { name: "Correct dashboard" })).toBeTruthy();
  });
  it.each(["Student", "Osas", "Admin"])("renders only the %s navigation", role => {
    auth.user = { authenticated: true, roles: [role] };
    const home = role === "Admin" ? "/admin" : role === "Osas" ? "/osas" : "/app";
    render(<MemoryRouter initialEntries={[home]}><AppShell><h1>Dashboard content</h1></AppShell></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "Dashboard content" })).toBeTruthy();
    if (role !== "Student") expect(screen.queryByRole("link", { name: "Browse" })).toBeNull();
    if (role !== "Admin") expect(screen.queryByRole("link", { name: "Account Management" })).toBeNull();
    if (role === "Student") expect(screen.queryByRole("link", { name: "Inquiries" })).toBeNull();
  });
});
