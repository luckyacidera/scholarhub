// @vitest-environment jsdom
import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { VerificationCodeInput } from "./VerificationCodeInput";

afterEach(cleanup);

function Field() {
  const [value, setValue] = useState("");
  return <><VerificationCodeInput value={value} onChange={setValue} onBlur={() => {}} inputRef={null} invalid={false} disabled={false} /><output data-testid="code">{value}</output></>;
}

describe("verification code entry", () => {
  it("advances on digits and supports backspace and arrow navigation", () => {
    render(<Field />);
    const fields = screen.getAllByRole("textbox");
    fireEvent.change(fields[0]!, { target: { value: "4" } });
    expect(document.activeElement).toBe(fields[1]);
    fireEvent.keyDown(fields[1]!, { key: "Backspace" });
    expect(document.activeElement).toBe(fields[0]);
    expect(screen.getByTestId("code").textContent).toBe("");
    fireEvent.keyDown(fields[0]!, { key: "ArrowRight" });
    expect(document.activeElement).toBe(fields[1]);
    fireEvent.change(fields[1]!, { target: { value: "x" } });
    expect(screen.getByTestId("code").textContent).toBe("");
  });

  it("pastes a complete code from any box and accepts one-time-code autofill", () => {
    render(<Field />);
    const fields = screen.getAllByRole("textbox");
    fireEvent.paste(fields[3]!, { clipboardData: { getData: () => "123 456" } });
    expect(screen.getByTestId("code").textContent).toBe("123456");
    expect((fields[5] as HTMLInputElement).value).toBe("6");
    fireEvent.change(fields[0]!, { target: { value: "654321" } });
    expect(screen.getByTestId("code").textContent).toBe("654321");
  });
});
