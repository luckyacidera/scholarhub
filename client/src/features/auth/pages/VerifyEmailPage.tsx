import { useState } from "react";
import { useLocation, Link, Navigate } from "react-router-dom";
import { BookOpen, ClipboardPaste } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "../../../app/AuthProvider";
import { Button } from "../../../components/ui/button";
import { Label } from "../../../components/ui/label";
import { apiRequest } from "../../../lib/api/client";
import { VerificationCodeInput } from "../components/VerificationCodeInput";

const codeSchema = z.object({
  email: z.email("Enter the email used for registration."),
  code: z.string().regex(/^\d{6}$/, "Enter the six-digit code from your email."),
});
type CodeValues = z.infer<typeof codeSchema>;
type VerificationLocation = { email?: string } | null;

export function VerifyEmailPage() {
  const location = useLocation();
  const { user } = useAuth();
  const startingEmail = (location.state as VerificationLocation)?.email ?? "";
  const { control, handleSubmit, getValues, setValue, formState: { errors } } = useForm<CodeValues>({
    resolver: zodResolver(codeSchema), defaultValues: { email: startingEmail, code: "" },
  });
  const [busy, setBusy] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  if (user?.authenticated) return <Navigate to="/scholarships" replace />;
  if (!z.email().safeParse(startingEmail).success) return <Navigate to="/register" replace />;

  async function confirm(values: CodeValues) {
    setBusy(true); setError(""); setMessage("");
    try {
      await apiRequest<{ message: string }>("/auth/confirm-email-pin", { method: "POST", body: JSON.stringify(values) });
      setVerified(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to confirm email.");
    } finally { setBusy(false); }
  }
  async function resend() {
    const email = getValues("email");
    if (!z.email().safeParse(email).success) { setError("Enter a valid email before requesting another code."); return; }
    setBusy(true); setError(""); setMessage("");
    try {
      const result = await apiRequest<{ message: string }>("/auth/resend-confirmation", { method: "POST", body: JSON.stringify({ email }) });
      setMessage(result.message);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to resend code.");
    } finally { setBusy(false); }
  }
  async function pasteCode() {
    setError("");
    try {
      const digits = (await navigator.clipboard.readText()).replace(/\D/g, "");
      if (digits.length !== 6) { setError("Copy the six-digit code from your email, then try again."); return; }
      setValue("code", digits, { shouldValidate: true, shouldTouch: true });
    } catch { setError("Clipboard access is unavailable. Tap a code box and paste the code there."); }
  }

  return (
    <main id="main-content" className="flex min-h-dvh items-center justify-center bg-background px-4 py-12 text-foreground">
      <div className="w-full max-w-md">
        <Link to="/" className="mb-10 flex min-h-10 items-center justify-center gap-3 font-heading text-lg font-semibold text-accent"><BookOpen size={24} strokeWidth={1.5} aria-hidden="true" />ScholarHub</Link>
        <h1 className="text-center font-heading text-2xl font-semibold sm:text-3xl">Confirm your email</h1>
        <p className="mt-3 text-center text-sm leading-6 text-muted">A confirmation code has been sent to <strong className="break-words font-semibold text-foreground">{startingEmail}</strong>.</p>
        <p className="mt-2 text-center text-sm leading-6 text-muted">Enter the six-digit code below. Codes expire after 10 minutes.</p>
        {verified ? (
          <div className="mt-8 text-center"><p className="text-sm text-foreground" role="status">Email confirmed. Your account is ready.</p>
            <Button asChild className="mt-5 h-11 w-full"><Link to="/login">Continue to sign in</Link></Button></div>
        ) : (
          <>
            <form className="mt-8 space-y-5" onSubmit={(event) => void handleSubmit(confirm)(event)} noValidate>
              <div><div className="mb-3 flex items-center justify-between gap-3"><Label id="confirm-code-label" className="block text-sm" htmlFor="confirm-code">Verification code</Label><button type="button" onClick={() => void pasteCode()} disabled={busy} className="inline-flex min-h-10 items-center gap-1.5 text-xs font-medium text-accent hover:underline"><ClipboardPaste size={15} aria-hidden="true"/>Paste code</button></div>
                <Controller name="code" control={control} render={({ field }) => (
                  <VerificationCodeInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} inputRef={field.ref} invalid={Boolean(errors.code)} disabled={busy} />
                )} />
                {errors.code && <p id="confirm-code-error" role="alert" className="mt-2 text-xs text-danger">{errors.code.message}</p>}</div>
              {error && <p role="alert" className="text-sm text-danger">{error}</p>}
              {message && <p role="status" className="text-sm text-muted">{message}</p>}
              <Button disabled={busy} type="submit" className="h-11 w-full">{busy ? "Confirming…" : "Confirm email"}</Button>
            </form>
            <button className="mt-5 inline-flex min-h-10 w-full items-center justify-center text-sm font-medium text-accent hover:underline" type="button" onClick={() => void resend()} disabled={busy}>Resend verification code</button>
            <p className="mt-2 text-center text-xs leading-5 text-muted">If you just requested a code, wait 60 seconds before resending.</p>
          </>
        )}
      </div>
    </main>
  );
}
