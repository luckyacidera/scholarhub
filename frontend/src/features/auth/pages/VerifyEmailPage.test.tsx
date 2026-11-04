// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { VerifyEmailPage } from "./VerifyEmailPage";

vi.mock("../../../app/AuthProvider", () => ({ useAuth: () => ({ user: null }) }));
afterEach(cleanup);

it("pastes the six-digit code copied from an email", async () => {
  Object.defineProperty(navigator, "clipboard", { configurable: true, value: { readText: vi.fn(async () => "123 456") } });
  render(<MemoryRouter initialEntries={[{ pathname: "/verify-email", state: { email: "student@example.com" } }]}><Routes><Route path="/verify-email" element={<VerifyEmailPage />}/></Routes></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: "Paste code" }));
  await waitFor(() => expect((screen.getByRole("textbox", { name: "Code digit 1 of 6" }) as HTMLInputElement).value).toBe("1"));
  expect((screen.getByRole("textbox", { name: "Code digit 6 of 6" }) as HTMLInputElement).value).toBe("6");
});
