import { useRef, type Ref } from "react";
import { Input } from "../../../components/ui/input";

type Props = {
  value: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  inputRef: Ref<HTMLInputElement>;
  invalid: boolean;
  disabled: boolean;
};

export function VerificationCodeInput({ value, onChange, onBlur, inputRef, invalid, disabled }: Props) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const digits = Array.from({ length: 6 }, (_, index) => value[index]?.trim() ?? "");

  function update(index: number, text: string) {
    const incoming = text.replace(/\D/g, "");
    if (text && !incoming) return;
    const next = [...digits];
    if (!incoming) next[index] = "";
    else incoming.slice(0, 6 - index).split("").forEach((digit, offset) => { next[index + offset] = digit; });
    onChange(next.map(digit => digit || " ").join("").trimEnd());
    if (incoming) inputs.current[Math.min(index + incoming.length, 5)]?.focus();
  }

  return <div role="group" aria-labelledby="confirm-code-label" className="grid grid-cols-6 gap-2 sm:gap-3">
    {digits.map((digit, index) => <Input
      key={index}
      id={index === 0 ? "confirm-code" : `confirm-code-${index + 1}`}
      ref={element => {
        inputs.current[index] = element;
        if (index === 0) {
          if (typeof inputRef === "function") inputRef(element);
          else if (inputRef) inputRef.current = element;
        }
      }}
      value={digit}
      type="text"
      inputMode="numeric"
      autoComplete={index === 0 ? "one-time-code" : "off"}
      aria-label={`Code digit ${index + 1} of 6`}
      aria-invalid={invalid}
      aria-describedby={invalid ? "confirm-code-error" : undefined}
      disabled={disabled}
      className="h-14 min-w-0 rounded-xl px-0 text-center font-mono text-2xl sm:h-16"
      onFocus={event => event.currentTarget.select()}
      onChange={event => update(index, event.target.value)}
      onBlur={onBlur}
      onPaste={event => {
        event.preventDefault();
        const text = event.clipboardData.getData("text").replace(/\D/g, "");
        if (text) update(text.length >= 6 ? 0 : index, text);
      }}
      onKeyDown={event => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          inputs.current[Math.max(0, Math.min(5, index + (event.key === "ArrowLeft" ? -1 : 1)))]?.focus();
        } else if (event.key === "Backspace" && !digit && index > 0) {
          event.preventDefault();
          update(index - 1, "");
          inputs.current[index - 1]?.focus();
        }
      }}
    />)}
  </div>;
}
