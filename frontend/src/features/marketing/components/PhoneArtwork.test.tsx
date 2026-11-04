// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { PhoneArtwork } from "./PhoneArtwork";

afterEach(cleanup);

it("shows the corrected login phone PNG directly with separate floating objects", () => {
  render(<PhoneArtwork variant="login" />);
  const artwork = screen.getByRole("img", { name: /tracked scholarship phone/i });
  expect(artwork.querySelector('.public-phone-art__theme--light > image[href="/images/login-light.png"]')).toBeTruthy();
  expect(artwork.querySelector('.public-phone-art__theme--dark > image[href="/images/login-dark.png"]')).toBeTruthy();
  expect(artwork.querySelector('image[href*="login-reference"]')).toBeNull();
  expect(artwork.querySelectorAll(".public-phone-art__float image")).toHaveLength(4);
});
