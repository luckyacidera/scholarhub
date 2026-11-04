import { ConfirmationModal } from "../../../components/ConfirmationModal";
import { AccountDetailsForm, PasswordForm } from "../../../app/AccountProfilePage";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate } from "react-router-dom";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ListChecks, Bell, MessageSquareText, ShieldCheck, Download } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import { useTrackedScholarships } from "../../../app/TrackedScholarshipsProvider";
import { useAuth } from "../../../app/AuthProvider";
import { apiRequest } from "../../../lib/api/client";

const schema = z.object({
  yearLevel: z.enum(["", "first", "second", "third", "fourth", "other"]),
  studyField: z.enum(["", "computing", "health", "engineering", "business", "other"]),
  emailForReminders: z.union([z.email(), z.literal("")]),
  reminderConsent: z.boolean(),
});
type Values = z.infer<typeof schema>;
type ServerProfile = Values & { consentAt: string | null };
const blank: Values = { yearLevel: "", studyField: "", emailForReminders: "", reminderConsent: false };

export function ProfilePage() {
  const { user, loading, logout } = useAuth();
  const cache = useQueryClient();
  const { tracked } = useTrackedScholarships();
  const [message, setMessage] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [mobileTab, setMobileTab] = useState<"account" | "study" | "workspace" | "security">("account");
  const { register, handleSubmit, reset, formState: { errors } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: blank });
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ["account", "profile"],
    queryFn: () => apiRequest<ServerProfile>("/profile"), enabled: !!user?.authenticated });
  const [loaded, setLoaded] = useState<string | null>(null);
  useEffect(() => {
    if (!data || loaded === JSON.stringify(data)) return;
    setLoaded(JSON.stringify(data));
    reset({ yearLevel: data.yearLevel as Values["yearLevel"], studyField: data.studyField as Values["studyField"],
      emailForReminders: data.emailForReminders ?? "", reminderConsent: data.reminderConsent });
  }, [data, loaded, reset]);
  if (!loading && !user?.authenticated) return <Navigate to="/login" replace />;
  async function save(values: Values) {
    setMessage("");
    try {
      await apiRequest<void>("/profile", { method: "PUT", body: JSON.stringify({ ...values,
        emailForReminders: values.reminderConsent ? values.emailForReminders || null : null }) });
      setMessage("Preferences saved to your account.");
      await cache.invalidateQueries({ queryKey: ["account", "profile"] });
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : "Unable to save preferences."); }
  }
  async function clear() {
    try { await apiRequest<void>("/profile", { method: "DELETE" }); reset(blank);setMessage("Profile preferences deleted.");await cache.invalidateQueries({ queryKey: ["account", "eligibility-profile"] });await refetch(); }
    catch (cause) { setMessage(cause instanceof Error ? cause.message : "Unable to delete preferences."); }
  }
  async function exportData() {
    try {
      const result = await apiRequest<Record<string, unknown>>("/account/export");
      const blob = new Blob([JSON.stringify(result, null, 2)], { type: "application/json" });
      const uri = URL.createObjectURL(blob);
      const a = document.createElement("a");a.href=uri;a.download="scholarhub-account-export.json";a.click();URL.revokeObjectURL(uri);
    } catch (cause) { setMessage(cause instanceof Error ? cause.message : "Export failed."); }
  }
  async function deleteAccount() {
    await apiRequest<void>("/auth/delete-account", { method: "POST", body: JSON.stringify({ password: deletePassword }) });
    await logout().catch(() => undefined);
    window.location.assign("/scholarships");
  }
  return <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pt-10">
    <h1 className="text-2xl font-semibold leading-8 tracking-tight">Profile</h1>
    <p className="mt-2 max-w-prose text-sm leading-6 text-muted">Your study preferences and account settings. Eligibility decisions belong to providers.</p>
    <div role="tablist" aria-label="Profile sections" className="sticky top-14 z-10 -mx-4 mt-5 grid grid-cols-4 border-b border-border bg-background px-4 sm:hidden">{([ ["account", "Account"], ["study", "Study"], ["workspace", "Workspace"], ["security", "Security"] ] as const).map(([key,label]) => <button key={key} type="button" role="tab" aria-selected={mobileTab === key} onClick={() => setMobileTab(key)} className={`min-h-11 border-b-2 px-1 text-xs ${mobileTab === key ? "border-accent font-semibold text-accent" : "border-transparent text-muted"}`}>{label}</button>)}</div>
    <div className={`${mobileTab === "account" ? "block" : "hidden"} mt-6 sm:mt-8 sm:block`}><AccountDetailsForm/></div>
    {isPending && <div aria-label="Loading profile" className="mt-10 h-16 max-w-md rounded-sm bg-surface-muted" />}
    {isError && <p role="alert" className="mt-10 text-sm">Could not load profile. <Button variant="outline" size="sm" onClick={() => void refetch()}>Retry</Button></p>}
    {!isPending && <div className="mt-6 grid items-start gap-12 sm:mt-10 lg:grid-cols-5">
      <section className={`${mobileTab === "study" ? "block" : "hidden"} min-w-0 sm:block lg:col-span-3`} aria-labelledby="preferences-title">
        <h2 id="preferences-title" className="text-base font-semibold">Study preferences</h2>
        <p className="mt-2 text-sm leading-6 text-muted">Optional information. Reminders require separate consent and an enabled email service.</p>
        <form onSubmit={event => void handleSubmit(save)(event)} noValidate className="mt-6 space-y-6">
          <div className="rounded-lg border border-border p-4">
            <h3 className="text-sm font-semibold">Student eligibility profile</h3>
            <p className="mt-2 text-sm leading-6 text-muted">Your education, enrollment and household answers are managed in one place and reused when you browse scholarships.</p>
            <Button asChild variant="outline" className="mt-3"><Link to="/eligibility">View or update eligibility profile</Link></Button>
          </div>
          <div><Label htmlFor="profile-email">Verified account email for reminders</Label><Input id="profile-email" type="email" className="mt-2" placeholder={user?.email ?? ""} aria-describedby={errors.emailForReminders ? "profile-email-error" : undefined} {...register("emailForReminders")} />
            {errors.emailForReminders && <p id="profile-email-error" role="alert" className="mt-2 text-xs text-danger">{errors.emailForReminders.message}</p>}</div>
          <label className="flex min-h-10 cursor-pointer items-start gap-3 text-sm leading-6"><input type="checkbox" className="mt-1 size-4 shrink-0 accent-accent" {...register("reminderConsent")} />
            <span>Email me tracked scholarship deadline reminders and scholarship-office inquiry replies.</span></label>
          <div className="flex flex-wrap gap-3"><Button type="submit">Save preferences</Button><Button type="button" variant="outline" onClick={() => void clear()}>Clear preferences</Button></div>
          {message && <p role="status" className="text-sm text-muted">{message}</p>}
        </form>
      </section>
      <aside className={`${mobileTab === "workspace" ? "block" : "hidden"} min-w-0 sm:block lg:col-span-2`} aria-label="Account summary">
        <h2 className="text-base font-semibold">Your workspace</h2>
        {user?.firstName && <p className="mt-2 text-sm text-muted">Account: {user.firstName} {user.lastName}</p>}
        <div className="mt-5 divide-y divide-border border-y border-border"><Link to="/app/tracked" className="flex min-h-14 items-center justify-between gap-3 text-sm hover:text-accent"><span className="inline-flex items-center gap-3"><ListChecks size={18} strokeWidth={1.5} aria-hidden="true" /> Tracked scholarships</span><span className="font-mono tabular-nums text-muted">{Object.keys(tracked).length}</span></Link>
          <Link to="/app/notifications" className="flex min-h-14 items-center gap-3 text-sm hover:text-accent"><Bell size={18} strokeWidth={1.5}/> Notification inbox</Link>
          <Link to="/app/questions" className="flex min-h-14 items-center gap-3 text-sm hover:text-accent"><MessageSquareText size={18} strokeWidth={1.5}/> Your questions to OSAS</Link>
        </div>
        <div className="mt-8 flex items-start gap-3 border-t border-border pt-5"><ShieldCheck size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" /><p className="text-xs leading-5 text-muted">Tracking notes are your own records, not provider application statuses. You can export or remove account data.</p></div>
        <Button type="button" variant="outline" className="mt-5" onClick={() => void exportData()}><Download size={16} strokeWidth={1.5} aria-hidden="true" /> Export data</Button>
        <section className="mt-12 border-t border-border pt-6"><h3 className="text-sm font-semibold">Delete account</h3><p className="mt-2 text-xs leading-5 text-muted">Permanently removes your account, saved preferences and tracked records.</p>
          <Button type="button" variant="dangerOutline" className="mt-4" onClick={() => {setDeletePassword("");setConfirmDelete(true);}}>Review deletion</Button>
          <ConfirmationModal open={confirmDelete} title="Delete your account?" description="This permanently removes your account, saved preferences and tracked records. This cannot be undone." confirmLabel="Permanently delete" disabled={!deletePassword} onClose={()=>{setConfirmDelete(false);setDeletePassword("");}} onConfirm={deleteAccount}>
            <Label htmlFor="delete-password">Confirm password</Label><Input id="delete-password" type="password" autoComplete="current-password" className="mt-2" value={deletePassword} onChange={e=>setDeletePassword(e.target.value)}/>
          </ConfirmationModal></section>
      </aside>
    </div>}
    <div className={`${mobileTab === "security" ? "block" : "hidden"} sm:block`}><PasswordForm/></div>
  </main>;
}
