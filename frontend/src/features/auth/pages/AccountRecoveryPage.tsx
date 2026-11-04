import { useState, type FormEvent } from "react";
import { useSearchParams, Link } from "react-router-dom";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import { apiRequest } from "../../../lib/api/client";

type Props = { mode: "forgot" | "reset" };

export function AccountRecoveryPage({ mode }: Props) {
  const [params] = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const userId = params.get("userId") ?? "";
  const token = params.get("token") ?? "";
  const title = mode === "forgot" ? "Reset your password" : "Choose a new password";
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();setMessage("");setError("");setBusy(true);
    try {
      const input = mode === "forgot" ? { email } : { userId, token, password };
      const endpoint = mode === "forgot" ? "/auth/forgot-password" : "/auth/reset-password";
      const result = await apiRequest<{ message: string }>(endpoint, { method: "POST", body: JSON.stringify(input) });
      setMessage(result.message);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "The request could not be completed."); }
    finally { setBusy(false); }
  }
  return <main id="main-content" className="mx-auto max-w-xl px-4 pb-20 pt-12 sm:px-6">
    <h1 className="text-2xl font-semibold">{title}</h1>
    <p className="mt-2 text-sm text-muted">{mode === "forgot" ? "Enter your account email. If an account exists, you will receive instructions." : "Confirm the request using the secure link sent to your email."}</p>
    <form className="mt-8 space-y-5" onSubmit={event => void submit(event)}>
      {mode === "forgot" && <div><Label htmlFor="recover-email">Email</Label><Input id="recover-email" className="mt-2" type="email" required value={email} onChange={e=>setEmail(e.target.value)}/></div>}
      {mode === "reset" && <div><Label htmlFor="recover-password">New password</Label><Input id="recover-password" className="mt-2" type="password" autoComplete="new-password" minLength={12} required value={password} onChange={e=>setPassword(e.target.value)}/></div>}
      {!userId && mode !== "forgot" ? <p role="alert" className="text-sm text-danger">The link is incomplete.</p> : <Button type="submit" disabled={busy}>{busy ? "Processing…" : mode === "forgot" ? "Send reset instructions" : "Reset password"}</Button>}
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {message && <p role="status" className="text-sm text-muted">{message}</p>}
    </form><Link to="/login" className="mt-8 inline-flex text-sm text-accent hover:underline">Back to sign in</Link>
  </main>;
}
