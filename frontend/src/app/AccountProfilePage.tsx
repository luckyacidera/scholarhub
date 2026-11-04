import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "./AuthProvider";
import { apiRequest } from "../lib/api/client";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";

export function AccountDetailsForm() {
  const { user, refresh } = useAuth();
  const [firstName, setFirstName] = useState(user?.firstName ?? "");
  const [lastName, setLastName] = useState(user?.lastName ?? "");
  const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try { await apiRequest("/account/profile", { method: "PUT", body: JSON.stringify({ firstName, lastName }) }); await refresh(); setMessage("Personal information saved."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Unable to save."); } finally { setBusy(false); }
  }
  return <section className="border-t border-border pt-6"><h2 className="text-base font-semibold">Personal information</h2><p className="mt-2 text-sm text-muted">{user?.email}</p>
    <form onSubmit={event => void save(event)} className="mt-5 max-w-xl space-y-4"><div className="grid gap-4 sm:grid-cols-2">
      <label htmlFor="account-first" className="text-xs">First name<Input id="account-first" className="mt-2" required maxLength={64} value={firstName} onChange={e => setFirstName(e.target.value)} autoComplete="given-name"/></label>
      <label htmlFor="account-last" className="text-xs">Last name<Input id="account-last" className="mt-2" required maxLength={64} value={lastName} onChange={e => setLastName(e.target.value)} autoComplete="family-name"/></label>
    </div><Button disabled={busy} type="submit">{busy ? "Saving…" : "Save information"}</Button>{message && <p role="status" className="text-sm text-muted">{message}</p>}</form>
  </section>;
}
export function PasswordForm() {
  const { user } = useAuth();
  const [currentPassword, setCurrent] = useState(""); const [newPassword, setNew] = useState(""); const [message, setMessage] = useState(""); const [busy, setBusy] = useState(false);
  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try { await apiRequest("/account/password", { method: "POST", body: JSON.stringify({ currentPassword, newPassword }) }); setCurrent(""); setNew(""); setMessage("Password updated. Other sessions have been revoked."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Unable to update password."); } finally { setBusy(false); }
  }
  return <section className="mt-10 border-t border-border pt-6"><h2 className="text-base font-semibold">Password</h2><p className="mt-2 text-sm text-muted">Use at least 12 characters with uppercase, lowercase, a number, and a symbol.</p><form onSubmit={event => void save(event)} className="mt-5 max-w-xl space-y-4">
    <input type="text" name="username" autoComplete="username" value={user?.email ?? ""} readOnly hidden/>
    <label htmlFor="account-current-password" className="block text-xs">Current password<Input id="account-current-password" type="password" autoComplete="current-password" required className="mt-2" value={currentPassword} onChange={e => setCurrent(e.target.value)}/></label>
    <label htmlFor="account-new-password" className="block text-xs">New password<Input id="account-new-password" type="password" autoComplete="new-password" required minLength={12} className="mt-2" value={newPassword} onChange={e => setNew(e.target.value)}/></label>
    <Button type="submit" variant="outline" disabled={busy}>{busy ? "Updating…" : "Change password"}</Button>{message && <p role="status" className="text-sm text-muted">{message}</p>}
  </form></section>;
}
export function AccountProfilePage() {
  return <main id="main-content" className="mx-auto max-w-6xl px-4 py-9 sm:px-6"><h1 className="text-2xl font-semibold">Profile</h1><p className="mb-8 mt-2 text-sm text-muted">Manage your personal information and sign-in security.</p><AccountDetailsForm/><PasswordForm/></main>;
}
type SystemSettings = { emailEnabled: boolean; publicUrl: string; passwordMinimumLength: number; lockoutMinutes: number; failedAttempts: number; sessionHours: number };
export function AdminSettingsPage() {
  const settings = useQuery({ queryKey: ["admin", "settings"], queryFn: () => apiRequest<SystemSettings>("/admin/settings") });
  return <main id="main-content" className="mx-auto max-w-6xl px-4 py-9 sm:px-6"><h1 className="text-2xl font-semibold">System settings</h1><p className="mt-2 text-sm text-muted">Review the active security and delivery configuration.</p>
    {settings.isPending ? <p className="mt-8" role="status">Loading settings…</p> : settings.isError ? <p role="alert" className="mt-8">Could not load settings. <button onClick={() => void settings.refetch()} className="text-accent">Retry</button></p> : <dl className="mt-8 max-w-2xl divide-y divide-border border-y border-border">{[
      ["Email delivery", settings.data.emailEnabled ? "Enabled" : "Disabled"], ["Public site", settings.data.publicUrl], ["Minimum password length", `${settings.data.passwordMinimumLength} characters`], ["Failed login threshold", `${settings.data.failedAttempts} attempts`], ["Login lockout", `${settings.data.lockoutMinutes} minutes`], ["Session lifetime", `${settings.data.sessionHours} hours`],
    ].map(([label, value]) => <div key={label} className="flex flex-wrap justify-between gap-3 py-4 text-sm"><dt className="text-muted">{label}</dt><dd>{value}</dd></div>)}</dl>}
    <p className="mt-5 max-w-2xl text-xs leading-5 text-muted">Security and email settings are managed through server configuration. Secrets are never exposed here. Use Profile to change your password, and the theme control to change appearance.</p>
  </main>;
}
