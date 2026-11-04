import { ConfirmationModal } from "../../../components/ConfirmationModal";
import { Pencil, Trash2 } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../../app/AuthProvider";
import { apiRequest, type PageResult } from "../../../lib/api/client";
import { Button } from "../../../components/ui/button";
import { PaginationBar } from "../../../components/PaginationBar";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import type { Scholarship } from "../../scholarships/types";

const schema = z.object({
  name: z.string().min(2).max(180), provider: z.string().min(2).max(120),
  providerKey: z.enum(["unifast", "dost", "ched", "owwa", "university", "foundation"]),
  type: z.string().min(2).max(80), audience: z.enum(["general", "incoming", "stem", "ofw"]),
  description: z.string().min(10).max(5000), officialUrl: z.url().refine(v => v.startsWith("https://"), "Official source must use HTTPS."),
  deadlineAt: z.string(), eligibilityToConfirm: z.string(), requirements: z.string(),
  benefitAmount: z.string().max(160), benefitDuration: z.string().max(160),
  returnService: z.string().max(1000), applicationSteps: z.string(),
});
type EditorValues = z.infer<typeof schema>;
const defaults: EditorValues = { name: "", provider: "", providerKey: "ched", type: "Financial aid", audience: "general",
  description: "", officialUrl: "", deadlineAt: "", eligibilityToConfirm: "", requirements: "", benefitAmount: "", benefitDuration: "", returnService: "", applicationSteps: "" };

export function OsasPage() {
  const { user, loading } = useAuth();
  const cache = useQueryClient();
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState("");
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const [selected, setSelected] = useState<string[]>([]);
 const [batchDeleting, setBatchDeleting] = useState(false);
 const [deleting, setDeleting] = useState<{id:string;name:string}|null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [noticeTitle, setNoticeTitle] = useState("");
  const [noticeSummary, setNoticeSummary] = useState("");
  const [noticeSource, setNoticeSource] = useState("");
  const { register, handleSubmit, formState: { errors }, reset } = useForm<EditorValues>({ resolver: zodResolver(schema), defaultValues: defaults });
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ["osas", "scholarships", page, size], queryFn: () => apiRequest<PageResult<Scholarship>>(`/osas/scholarships?page=${page}&pageSize=${size}`), enabled: !!user?.roles.includes("Osas") });
  if (!loading && !user?.authenticated) return <Navigate to="/login" replace />;
  if (!loading && !user?.roles.includes("Osas")) return <Navigate to="/scholarships" replace />;
 async function deleteSelected() {
   const ids = selected.filter(id => data?.items.some(item => item.id === id && item.status === "Draft"));
   const failed: string[] = [];
   for (const id of ids) { try { await apiRequest(`/osas/scholarships/${id}`, { method: "DELETE" }); } catch { failed.push(id); } }
   setSelected(failed);
   await cache.invalidateQueries({ queryKey: ["osas", "scholarships"] });
   await cache.invalidateQueries({ queryKey: ["announcements"] });
   if (failed.length) throw new Error(`${ids.length - failed.length} deleted; ${failed.length} could not be deleted. Retry the remaining selection.`);
   setMessage(`${ids.length} scholarship drafts deleted.`);
 }
  async function create(values: EditorValues) {
    setMessage("");setError("");
    try {
      await apiRequest(editingId ? `/osas/scholarships/${editingId}` : "/osas/scholarships", {
        method: editingId ? "PUT" : "POST", body: JSON.stringify({
        ...values, deadlineAt: values.deadlineAt ? new Date(values.deadlineAt).toISOString() : null,
        eligibilityToConfirm: values.eligibilityToConfirm.split("\n").map(s => s.trim()).filter(Boolean),
        requirements: values.requirements.split("\n").map(s => s.trim()).filter(Boolean),
        applicationSteps: values.applicationSteps.split("\n").map(s => s.trim()).filter(Boolean),
      }) });
      reset(defaults);setEditingId(null);
      setMessage(editingId ? "Scholarship updated and returned to draft. Verification must be repeated." : "Draft created. Submit it for review before publication.");
      await cache.invalidateQueries({ queryKey: ["osas"] });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not create record."); }
  }
  function editRecord(record: Scholarship) {
    setEditingId(record.id);
    reset({
      name: record.name, provider: record.provider,
      providerKey: record.providerKey, type: record.type, audience: record.audience,
      description: record.description, officialUrl: record.officialUrl,
      deadlineAt: record.deadlineAt ? new Date(record.deadlineAt).toISOString().slice(0, 16) : "",
      eligibilityToConfirm: record.eligibilityToConfirm.join("\n"),
      requirements: record.sampleDocuments.join("\n"),
      benefitAmount: record.benefitAmount ?? "", benefitDuration: record.benefitDuration ?? "",
      returnService: record.returnService ?? "", applicationSteps: (record.applicationSteps ?? []).join("\n"),
    });
    document.getElementById("osas-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  async function deleteDraft(id: string) {
    setBusyId(id); setError("");
    try { await apiRequest(`/osas/scholarships/${id}`, { method: "DELETE" }); setMessage("Draft deleted."); await cache.invalidateQueries({ queryKey: ["osas"] }); }
    finally { setBusyId(""); }
  }
  async function transition(id: string, action: "review" | "publish" | "archive") {
    setBusyId(id);setError("");setMessage("");
    try {
      await apiRequest(`/osas/scholarships/${id}/${action}`, { method: "POST" });
      setMessage(`Scholarship ${action === "review" ? "submitted for review" : action === "publish" ? "published and verified" : "archived"}.`);
      await cache.invalidateQueries({ queryKey: ["osas"] });
      await cache.invalidateQueries({ queryKey: ["scholarships"] });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update record."); }
    finally { setBusyId(""); }
  }
  async function publishNotice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();setError("");setMessage("");
    try {
      await apiRequest("/osas/announcements", { method: "POST", body: JSON.stringify({
        title: noticeTitle, provider: "OSAS", category: "advisory", summary: noticeSummary,
        context: noticeSummary, toConfirm: ["Check the official source"], suggestedActions: ["Review the provider instructions"],
        officialUrl: noticeSource, scholarshipId: null,
      }) });
      setMessage("Announcement published.");setNoticeTitle("");setNoticeSummary("");setNoticeSource("");
      await cache.invalidateQueries({ queryKey: ["announcements"] });
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not publish announcement."); }
  }
  const inputClass="mt-2 h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-sm text-foreground";
  return <main id="main-content" className="mx-auto w-full max-w-6xl px-4 pb-20 pt-10 sm:px-6">
    <h1 className="text-2xl font-semibold">Scholarships</h1>
    <p className="mt-2 text-sm text-muted">Create, review, verify, and publish official scholarship information.</p>
    {error && <p role="alert" className="mt-5 text-sm text-danger">{error}</p>}
    {message && <p role="status" className="mt-5 text-sm text-muted">{message}</p>}
    <section className="mt-10"><h2 className="text-base font-semibold">Scholarship records</h2>
      {isPending && <p className="mt-4 text-sm text-muted">Loading records…</p>}
      {isError && <div className="mt-4 text-sm">Could not load records. <Button variant="outline" size="sm" onClick={() => void refetch()}>Retry</Button></div>}
      <div className="mt-4 divide-y divide-border border-y border-border">
        {data?.items.map(p => <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
          <input type="checkbox" aria-label={`Select ${p.name}`} className="size-4 accent-accent" checked={selected.includes(p.id)} onChange={e=>setSelected(ids=>e.target.checked?[...ids,p.id]:ids.filter(id=>id!==p.id))}/>
          <div className="min-w-0 flex-1"><p className="text-sm font-medium">{p.name}</p><p className="mt-1 font-mono text-xs text-muted">{p.status}{p.isSample ? " · Sample" : ""} · {p.provider}</p></div>
          <div className="flex flex-wrap gap-2">
            {p.status !== "Archived" && <Button size="icon" variant="outline" aria-label={`Edit ${p.name}`} title="Edit scholarship" onClick={() => editRecord(p)}><Pencil size={16} /></Button>}
            {p.status === "Draft" && <Button size="sm" variant="outline" disabled={busyId === p.id} onClick={() => void transition(p.id,"review")}>Send to review</Button>}
            {p.status === "InReview" && <Button size="sm" disabled={busyId === p.id} onClick={() => void transition(p.id,"publish")}>Verify and publish</Button>}
            {p.status !== "Archived" && <Button size="sm" variant="outline" disabled={busyId === p.id} onClick={() => void transition(p.id,"archive")}>Archive</Button>}
            {p.status === "Draft" && <Button size="icon" variant="dangerOutline" aria-label={`Delete draft ${p.name}`} title="Delete draft" disabled={busyId === p.id} onClick={() => setDeleting({id:p.id,name:p.name})}><Trash2 size={16} /></Button>}
          </div>
        </div>)}
      </div>
      <div className="mt-3 flex items-center justify-between gap-3"><p className="text-xs text-muted">{selected.length} selected. Only drafts can be deleted.</p>{selected.length > 0 && <Button variant="dangerOutline" size="sm" disabled={!selected.some(id=>data?.items.some(item=>item.id===id&&item.status==="Draft"))} onClick={()=>setBatchDeleting(true)}><Trash2 size={15}/>Delete selected drafts</Button>}</div>
      {data && <PaginationBar page={page} pageSize={size} total={data.total} onPage={n=>{setPage(n);setSelected([]);}} onPageSize={n=>{setPage(1);setSize(n);setSelected([]);}} />}
    </section>
    <div className="mt-12 grid gap-12 lg:grid-cols-2">
      <section id="osas-editor"><h2 className="text-base font-semibold">{editingId ? "Edit scholarship record" : "New scholarship draft"}</h2>
        {editingId && <p className="mt-2 text-xs leading-5 text-muted">Saving changes returns this scholarship to draft and clears its previous verification.</p>}
        <form className="mt-6 space-y-5" noValidate onSubmit={(event) => void handleSubmit(create)(event)}>
          {(["name","provider","type","officialUrl"] as const).map(field => <div key={field}>
            <Label htmlFor={`osas-${field}`}>{field === "officialUrl" ? "Official HTTPS source" : field === "name" ? "Scholarship name" : field === "provider" ? "Provider" : "Type"}</Label>
            <Input id={`osas-${field}`} className="mt-2" {...register(field)} aria-describedby={errors[field] ? `osas-${field}-error` : undefined}/>
            {errors[field] && <p role="alert" id={`osas-${field}-error`} className="mt-1 text-xs text-danger">{errors[field]?.message}</p>}
          </div>)}
          <div><Label htmlFor="osas-providerkey">Provider category</Label><select id="osas-providerkey" className={inputClass} {...register("providerKey")}><option value="ched">CHED</option><option value="unifast">UniFAST / CHED</option><option value="dost">DOST-SEI</option><option value="owwa">OWWA</option><option value="university">University</option><option value="foundation">Foundation</option></select></div>
          <div><Label htmlFor="osas-audience">Audience</Label><select id="osas-audience" className={inputClass} {...register("audience")}><option value="general">General</option><option value="incoming">Incoming students</option><option value="stem">Science and technology</option><option value="ofw">OFW dependents</option></select></div>
          <div><Label htmlFor="osas-description">Description</Label><textarea id="osas-description" rows={4} className={`${inputClass} h-auto py-3`} {...register("description")}/></div>
          <div><Label htmlFor="osas-deadline">Deadline (optional; use an ISO timestamp)</Label><Input id="osas-deadline" className="mt-2" type="datetime-local" {...register("deadlineAt")}/></div>
          <div><Label htmlFor="osas-criteria">Eligibility criteria to verify (one per line)</Label><textarea id="osas-criteria" rows={4} className={`${inputClass} h-auto py-3`} {...register("eligibilityToConfirm")}/></div>
          <div><Label htmlFor="osas-documents">Required documents (one per line)</Label><textarea id="osas-documents" rows={4} className={`${inputClass} h-auto py-3`} {...register("requirements")}/></div>
          <div><Label htmlFor="osas-amount">Award amount / benefits (official wording)</Label><Input id="osas-amount" className="mt-2" placeholder="Leave blank until verified" {...register("benefitAmount")}/></div>
          <div><Label htmlFor="osas-duration">Benefit duration</Label><Input id="osas-duration" className="mt-2" placeholder="Leave blank until verified" {...register("benefitDuration")}/></div>
          <div><Label htmlFor="osas-return">Return-service obligation (or explicit none)</Label><textarea id="osas-return" rows={3} className={`${inputClass} h-auto py-3`} {...register("returnService")}/></div>
          <div><Label htmlFor="osas-steps">Application steps (one per line)</Label><textarea id="osas-steps" rows={5} className={`${inputClass} h-auto py-3`} {...register("applicationSteps")}/></div>
          <div className="flex flex-wrap gap-2"><Button type="submit">{editingId ? "Save changes" : "Create draft"}</Button>
            {editingId && <Button variant="outline" type="button" onClick={() => { setEditingId(null); reset(defaults); }}>Cancel editing</Button>}
          </div>
        </form>
      </section>
      <section><h2 className="text-base font-semibold">Publish an advisory</h2><p className="mt-2 text-sm text-muted">Only publish information you have checked against an official source.</p>
        <form className="mt-6 space-y-5" onSubmit={(event) => void publishNotice(event)}>
          <div><Label htmlFor="notice-title">Title</Label><Input id="notice-title" className="mt-2" required maxLength={200} value={noticeTitle} onChange={e=>setNoticeTitle(e.target.value)}/></div>
          <div><Label htmlFor="notice-summary">Summary</Label><textarea id="notice-summary" rows={4} required minLength={1} maxLength={1000} className={`${inputClass} h-auto py-3`} value={noticeSummary} onChange={e=>setNoticeSummary(e.target.value)}/></div>
          <div><Label htmlFor="notice-source">Official source URL</Label><Input id="notice-source" className="mt-2" type="url" required value={noticeSource} onChange={e=>setNoticeSource(e.target.value)}/></div>
          <Button type="submit">Publish advisory</Button>
        </form>
      </section>
    </div>
  <ConfirmationModal open={!!deleting} title="Confirm deletion" description={`Delete “${deleting?.name ?? ""}”? This cannot be undone.`} onClose={()=>setDeleting(null)} onConfirm={()=>deleting ? deleteDraft(deleting.id) : undefined}/>
 <ConfirmationModal open={batchDeleting} title="Delete selected scholarship drafts?" description="The selected records will be permanently deleted. This cannot be undone." onClose={()=>setBatchDeleting(false)} onConfirm={deleteSelected} confirmLabel="Delete selected"/>
</main>;
}
