// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { ScrollToTop } from "./ScrollToTop";

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

function Navigation() {
  const navigate = useNavigate();
  return <><button onClick={() => navigate("/scholarships?search=tes")}>Search</button><button onClick={() => navigate("/app/tracked")}>Tracked</button></>;
}

it("scrolls to the top on page changes but preserves position for query changes", () => {
  const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  render(<MemoryRouter initialEntries={["/scholarships"]}><ScrollToTop/><Navigation/></MemoryRouter>);
  expect(scroll).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Search" }));
  expect(scroll).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Tracked" }));
  expect(scroll).toHaveBeenCalledWith({ top: 0, left: 0, behavior: "instant" });
});
