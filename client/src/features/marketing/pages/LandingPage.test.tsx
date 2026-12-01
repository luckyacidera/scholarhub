// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { LandingPage } from "./LandingPage";

vi.mock("../../../app/AuthProvider", () => ({ useAuth: () => ({ user: null }) }));

afterEach(cleanup);

describe("public landing page", () => {
  it("shows public browsing and account actions", () => {
    render(<MemoryRouter><LandingPage /></MemoryRouter>);
    expect(screen.getByRole("heading", { name: "Organize scholarships in one place." })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Get started" }).getAttribute("href")).toBe("/register");
    expect(screen.getAllByRole("link", { name: "Browse scholarships" })).toHaveLength(2);
    expect(screen.queryByRole("link", { name: "Find scholarships" })).toBeNull();
    expect(screen.getByRole("link", { name: "Create account" }).getAttribute("href")).toBe("/register");
    const artwork = screen.getByRole("img", { name: /ScholarHub scholarship browsing phone/i });
    expect(artwork.querySelector('.public-phone-art__theme--light > image[href="/images/landing-light.png"]')).toBeTruthy();
    expect(artwork.querySelector('.public-phone-art__theme--dark > image[href="/images/landing-dark.png"]')).toBeTruthy();
    expect(artwork.querySelector('image[href*="landing-reference"]')).toBeNull();
    expect(artwork.querySelectorAll("svg image")).toHaveLength(8);
    for (const number of [1, 2, 3]) {
      expect(artwork.querySelector(`.public-phone-art__float image[href="/images/landing-obj${number}-light.png"]`)).toBeTruthy();
      expect(artwork.querySelector(`.public-phone-art__float image[href="/images/landing-obj${number}-dark.png"]`)).toBeTruthy();
    }
  });
});
