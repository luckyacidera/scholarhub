// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { useMobileDrawerMotion } from "./useMobileDrawerMotion";

afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

function Drawer({ onClose }: { onClose: () => void }) {
  const { closing, requestClose } = useMobileDrawerMotion(true, onClose);
  return <button onClick={requestClose} data-closing={closing}>Back</button>;
}

it("plays the mobile exit before closing the drawer", () => {
  vi.useFakeTimers();
  vi.stubGlobal("matchMedia", (query: string) => ({ matches: query.includes("max-width"), addEventListener: () => {}, removeEventListener: () => {} }));
  const close = vi.fn();
  render(<Drawer onClose={close}/>);
  fireEvent.click(screen.getByRole("button", { name: "Back" }));
  expect(screen.getByRole("button", { name: "Back" }).getAttribute("data-closing")).toBe("true");
  expect(close).not.toHaveBeenCalled();
  act(() => vi.advanceTimersByTime(280));
  expect(close).toHaveBeenCalledOnce();
  vi.unstubAllGlobals();
});
