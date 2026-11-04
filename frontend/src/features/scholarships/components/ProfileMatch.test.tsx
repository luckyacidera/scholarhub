// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ProfileMatch } from "./ProfileMatch";

afterEach(() => vi.unstubAllGlobals());

describe("possible fit screening", () => {
  it("renders only a possible match, never a final eligibility decision", async () => {
    vi.stubGlobal("fetch", vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      return new Response(JSON.stringify(url.endsWith("/security/csrf")
        ? { token: "sample-antiforgery-token" }
        : { status: "possibleMatch", reasons: ["No mismatch in screening answers."], disclaimer: "Provider decides." }),
        { status: 200, headers: { "Content-Type": "application/json" } });
    }));
    render(<ProfileMatch audience="general" scholarshipId="00000000-0000-0000-0000-000000000001" />);
    fireEvent.click(screen.getByRole("button", { name: "Check possible fit" }));
    await waitFor(() => expect(screen.getByText("Possible match")).toBeTruthy());
    expect(screen.queryByText("You qualify")).toBeNull();
  });
});
