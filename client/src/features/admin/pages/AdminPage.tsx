import { Modal } from "../../../components/ConfirmationModal";
import { useEffect, useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { MoreVertical, Plus, Search, Trash2, UserRoundMinus, LockKeyhole, ShieldCheck, LockKeyholeOpen, UserRoundCheck } from "lucide-react";
import { useAuth } from "../../../app/AuthProvider";
import { apiRequest, type PageResult } from "../../../lib/api/client";
import { PaginationBar } from "../../../components/PaginationBar";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import type { Account } from "../../operations/api/use-operations";

type Action = "role" | "deactivate" | "reactivate" | "lock" | "unlock" | "delete";
const actionLabels: Record<Action, string> = { role: "Change role", deactivate: "Deactivate account", reactivate: "Reactivate account", lock: "Lock for 24 hours", unlock: "Unlock account", delete: "Delete account" };
export function AdminPage({ kind = "officers" }: { kind?: "officers" | "students" }) {
  const { user } = useAuth(); const cache = useQueryClient();
  const [search, setSearch] = useState(""); const [page, setPage] = useState(1); const [rows, setRows] = useState(10);
  const [selected, setSelected] = useState<string[]>([]); const [message, setMessage] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const [inviting, setInviting] = useState(false); const [pending, setPending] = useState<{ account: Account; action: Action } | null>(null);
  const [role, setRole] = useState("Student"); const [confirmation, setConfirmation] = useState("");
  const users = useQuery({ queryKey: ["admin", "users", kind, search, page, rows], queryFn: () => apiRequest<PageResult<Account>>(`/admin/users?role=${kind === "students" ? "Student" : "staff"}&search=${encodeURIComponent(search)}&page=${page}&pageSize=${rows}`) });
  useEffect(() => {
    const close = (event: PointerEvent) => { if (!(event.target as Element).closest(".account-actions")) document.querySelectorAll("details.account-actions[open]").forEach(item => item.removeAttribute("open")); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") document.querySelectorAll("details.account-actions[open]").forEach(item => item.removeAttribute("open")); };
    document.addEventListener("pointerdown", close); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", close); document.removeEventListener("keydown", escape); };
  }, []);
  async function refresh() { await cache.invalidateQueries({ queryKey: ["admin"] }); setSelected([]); }
  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); const form = event.currentTarget; const data = new FormData(form); setBusy(true); setError(""); setMessage("");
    try { const result = await apiRequest<{ message: string }>(kind === "students" ? "/admin/students" : "/admin/officers", { method: "POST", body: JSON.stringify(Object.fromEntries(data)) }); setMessage(result.message); form.reset(); setInviting(false); await refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not create officer."); } finally { setBusy(false); }
  }
  function choose(account: Account, action: Action) { setPending({ account, action }); setRole(account.roles.includes("Admin") ? "Admin" : account.roles.includes("Osas") ? "Osas" : "Student"); setConfirmation(""); setError(""); }
  async function act(event: FormEvent) {
    event.preventDefault(); if (!pending) return; setBusy(true); setError(""); setMessage("");
    const { account, action } = pending; let endpoint = `/admin/users/${encodeURIComponent(account.id)}`; let method = "POST"; let body: string | undefined;
    if (action === "role") { endpoint += "/role"; method = "PUT"; body = JSON.stringify({ role }); }
    else if (action === "deactivate" || action === "reactivate") { endpoint += "/status"; body = JSON.stringify({ action }); }
    else if (action === "lock" || action === "unlock") { endpoint += "/lock"; method = action === "lock" ? "POST" : "DELETE"; }
    else method = "DELETE";
    try { await apiRequest(endpoint, { method, body }); setMessage(`${actionLabels[action]} completed for ${account.email}.`); setPending(null); await refresh(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to update account."); } finally { setBusy(false); }
  }
  const displayed = users.data?.items ?? [];
  return <main id="main-content" className="mx-auto max-w-6xl px-4 pb-20 pt-9 sm:px-6">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-semibold">{kind === "students" ? "Students" : "Officers and coordinators"}</h1><p className="mt-2 text-sm text-muted">{kind === "students" ? "Invite and manage student accounts." : "Invite officers and manage coordinator access."}</p></div><Button onClick={() => { setInviting(!inviting); setPending(null); }}><Plus size={16}/>{inviting ? "Close invitation" : kind === "students" ? "Add student" : "Add officer"}</Button></div>
    {message && <p role="status" className="mt-5 text-sm text-success">{message}</p>}
    {error && <p role="alert" className="mt-5 text-sm text-danger">{error}</p>}
    {inviting && <section className="mt-7 border-y border-border py-6"><h2 className="text-base font-semibold">Invite {kind === "students" ? "a student" : "an OSAS officer"}</h2><p className="mt-2 text-sm text-muted">A password setup link is sent to their email.</p>
      <form onSubmit={event => void invite(event)} className="mt-5 grid max-w-2xl gap-4 sm:grid-cols-2"><label htmlFor="officer-first" className="text-xs">First name<Input id="officer-first" className="mt-2" name="firstName" required maxLength={64}/></label><label htmlFor="officer-last" className="text-xs">Last name<Input id="officer-last" className="mt-2" name="lastName" required maxLength={64}/></label><label htmlFor="officer-email" className="text-xs sm:col-span-2">{kind === "students" ? "Student email" : "Officer email"}<Input id="officer-email" className="mt-2" name="email" required type="email" maxLength={254}/></label><div className="sm:col-span-2"><Button disabled={busy} type="submit">{busy ? "Creating…" : "Send invitation"}</Button></div></form>
    </section>}
    {pending && <Modal open={!!pending} title={actionLabels[pending.action]} onClose={() => setPending(null)} busy={busy}>
      
      <p className="mt-3 text-sm text-muted">Account: <span className="font-medium text-foreground">{pending.account.email}</span></p>
      <form onSubmit={event => void act(event)} className="mt-4 max-w-lg space-y-4">
        {pending.action === "role" ? <label className="block text-xs">Replacement role<select className="mt-2 block h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-sm" value={role} onChange={e => setRole(e.target.value)}><option value="Student">Student</option><option value="Osas">OSAS Officer</option><option value="Admin">Administrator</option></select><span className="mt-2 block text-muted">Replaces existing roles and signs out existing sessions. Administrators can manage all accounts.</span></label> : <p className="text-sm text-muted">{pending.action === "delete" ? "Permanently removes this account and its personal records. Audit history is retained." : "Access changes take effect on the next request. Reassign a coordinator's scholarships first."}</p>}
        <label htmlFor="confirm-account-email" className="block text-xs">Type {pending.account.email} to confirm<Input id="confirm-account-email" className="mt-2" value={confirmation} onChange={e => setConfirmation(e.target.value)} required autoComplete="off"/></label>
        <div className="flex gap-2"><Button type="submit" variant={pending.action === "role" ? "default" : "dangerOutline"} disabled={busy || confirmation !== pending.account.email}>{busy ? "Saving…" : `Confirm ${pending.action === "role" ? "role change" : pending.action}`}</Button><Button variant="outline" type="button" onClick={() => setPending(null)} disabled={busy}>Cancel</Button></div>
      </form>
    </Modal>}
    <div className="mt-8 flex flex-wrap items-center justify-between gap-4"><label htmlFor="account-search" className="relative block w-80 max-w-full"><span className="sr-only">Search accounts</span><Search size={16} className="absolute left-3 top-3 text-muted"/><Input id="account-search" className="pl-9" placeholder="Search by name or email" value={search} onChange={e => { setSearch(e.target.value); setPage(1); setSelected([]); }}/></label><span className="text-xs text-muted">{selected.length} selected · {users.data?.total ?? 0} accounts</span></div>
    {users.isPending ? <p className="mt-6" role="status">Loading accounts…</p> : users.isError ? <p role="alert" className="mt-6">Unable to load accounts. <Button variant="outline" size="sm" onClick={() => void users.refetch()}>Retry</Button></p> : <>
      <div className="mt-5 overflow-x-auto pb-52"><table className="w-full border-collapse text-left text-sm"><thead className="border-y border-border bg-surface-muted text-xs text-muted"><tr>
        <th className="w-10 px-3 py-3"><input type="checkbox" aria-label="Select visible accounts" checked={displayed.length > 0 && displayed.every(x => selected.includes(x.id))} onChange={e => setSelected(e.target.checked ? displayed.map(x => x.id) : [])}/></th><th className="py-3 pr-4 font-medium">Account</th><th className="py-3 pr-4 font-medium">Role</th><th className="py-3 pr-4 font-medium">Status</th><th className="py-3 text-right font-medium"><span className="sr-only">Actions</span></th>
      </tr></thead><tbody className="divide-y divide-border">{displayed.map(item => <tr key={item.id} className={selected.includes(item.id) ? "bg-accent-subtle" : "hover:bg-surface-muted"}>
        <td className="px-3 py-4"><input type="checkbox" aria-label={`Select ${item.email}`} checked={selected.includes(item.id)} onChange={e => setSelected(ids => e.target.checked ? [...ids, item.id] : ids.filter(id => id !== item.id))}/></td>
        <td className="min-w-48 py-4 pr-4"><p className="font-medium">{item.firstName} {item.lastName}{item.id === user?.id && <span className="ml-2 text-xs text-muted">You</span>}</p><p className="mt-1 text-xs text-muted">{item.email}</p></td>
        <td className="py-4 pr-4 text-xs">{item.roles.map(r => r === "Osas" ? "OSAS Officer" : r === "Admin" ? "Administrator" : r).join(", ")}</td>
        <td className="py-4 pr-4 text-xs"><span className={item.isActive === false || item.isLocked ? "text-warning" : "text-success"}>{item.isActive === false ? "Deactivated" : item.isLocked ? "Locked" : item.emailConfirmed ? "Active" : "Unconfirmed"}</span></td>
        <td className="py-2 text-right"><details className="account-actions"><summary aria-label={`Actions for ${item.email}`}><MoreVertical size={18}/></summary><div className="account-actions-menu">{(["role", item.isLocked ? "unlock" : "lock", item.isActive === false ? "reactivate" : "deactivate", "delete"] as Action[]).map(action => <button key={action} type="button" disabled={item.id === user?.id} aria-label={actionLabels[action]} title={actionLabels[action]} className={action === "role" ? "" : "account-action-danger"} onClick={e => { e.currentTarget.closest("details")?.removeAttribute("open"); choose(item, action); }}>{action === "role" ? <ShieldCheck size={16} aria-hidden="true"/> : action === "lock" ? <LockKeyhole size={16} aria-hidden="true"/> : action === "unlock" ? <LockKeyholeOpen size={16} aria-hidden="true"/> : action === "deactivate" ? <UserRoundMinus size={16} aria-hidden="true"/> : action === "reactivate" ? <UserRoundCheck size={16} aria-hidden="true"/> : <Trash2 size={16} aria-hidden="true"/>}{actionLabels[action]}</button>)}</div></details></td>
      </tr>)}</tbody></table>{displayed.length === 0 && <p className="py-8 text-sm text-muted">No matching accounts.</p>}</div>
      <div className="-mt-48"><PaginationBar page={page} pageSize={rows} total={users.data.total} onPage={n => { setPage(n); setSelected([]); }} onPageSize={n => { setPage(1); setRows(n); setSelected([]); }}/></div>
    </>}
  </main>;
}
