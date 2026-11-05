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
type SystemSettings = { studentRegistrationOpen: boolean; reminderEmailsEnabled: boolean; emailConfigured: boolean; updatedAtUtc: string | null };
export function AdminSettingsPage() {
  const settings = useQuery({ queryKey: ["admin", "settings"], queryFn: () => apiRequest<SystemSettings>("/admin/settings") });
  const [draft, setDraft] = useState<{ studentRegistrationOpen: boolean; reminderEmailsEnabled: boolean } | null>(null);
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState("");
  const active = draft ?? settings.data ?? { studentRegistrationOpen: true, reminderEmailsEnabled: true };
  async function save(event: FormEvent) { event.preventDefault(); setBusy(true); setMessage(""); try { await apiRequest("/admin/settings", { method: "PUT", body: JSON.stringify(active) }); await settings.refetch(); setDraft(null); setMessage("Settings saved and applied."); } catch(error) { setMessage(error instanceof Error ? error.message : "Could not save settings."); } finally { setBusy(false); } }
  return <main id="main-content" className="mx-auto max-w-6xl px-4 py-9 sm:px-6"><h1 className="text-2xl font-semibold">System settings</h1><p className="mt-2 text-sm text-muted">Manage access and reminder delivery for ScholarHub.</p>
    {settings.isPending ? <p className="mt-8" role="status">Loading settings…</p> : settings.isError ? <p role="alert" className="mt-8">Could not load settings. <button onClick={() => void settings.refetch()} className="text-accent">Retry</button></p> : <form onSubmit={event => void save(event)} className="mt-8 max-w-2xl space-y-6"><div className="divide-y divide-border border-y border-border">
      <label className="flex min-h-20 cursor-pointer items-center justify-between gap-5 py-4"><span><span className="block text-sm font-medium">Student registration</span><span className="mt-1 block text-xs text-muted">Allow new students to create accounts.</span></span><input type="checkbox" className="size-5 accent-accent" checked={active.studentRegistrationOpen} onChange={event => setDraft({ studentRegistrationOpen: event.target.checked, reminderEmailsEnabled: active.reminderEmailsEnabled })}/></label>
      <label className="flex min-h-20 cursor-pointer items-center justify-between gap-5 py-4"><span><span className="block text-sm font-medium">Reminder emails</span><span className="mt-1 block text-xs text-muted">Send due date and inquiry reminder emails to students who opted in.</span></span><input type="checkbox" className="size-5 accent-accent" checked={active.reminderEmailsEnabled} disabled={!settings.data.emailConfigured} onChange={event => setDraft({ studentRegistrationOpen: active.studentRegistrationOpen, reminderEmailsEnabled: event.target.checked })}/></label>
    </div>{!settings.data.emailConfigured && <p className="text-xs text-muted">Email delivery requires server SMTP configuration.</p>}<Button type="submit" disabled={busy || !draft}>{busy ? "Saving…" : "Save settings"}</Button>{message && <p role="status" className="text-sm text-muted">{message}</p>}</form>}
  </main>;
}
