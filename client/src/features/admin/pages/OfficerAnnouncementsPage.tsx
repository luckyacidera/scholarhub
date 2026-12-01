import { ConfirmationModal } from "../../../components/ConfirmationModal";
import { Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { useAuth } from "../../../app/AuthProvider";
import { apiRequest, type PageResult } from "../../../lib/api/client";
import { PaginationBar } from "../../../components/PaginationBar";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";

type Announcement={id:string;title:string;provider:string;summary:string;category:string;context:string;officialUrl:string;scholarshipId:string|null;toConfirm:string[];suggestedActions:string[];isSample:boolean};
const schema=z.object({title:z.string().trim().min(1).max(200),provider:z.string().trim().min(1).max(120),category:z.enum(["advisory","intake","requirements"]),summary:z.string().trim().min(1).max(1000),context:z.string().trim().min(1).max(4000),officialUrl:z.string().url().refine(v=>v.startsWith("https://"),"Use an HTTPS URL"),scholarshipId:z.string(),toConfirm:z.string(),suggestedActions:z.string()});
type Values=z.infer<typeof schema>;
const defaults:Values={title:"",provider:"OSAS",category:"advisory",summary:"",context:"",officialUrl:"",scholarshipId:"",toConfirm:"",suggestedActions:""};
export function OfficerAnnouncementsPage(){
 const {user,loading}=useAuth();const cache=useQueryClient();
 const [batchDeleting, setBatchDeleting] = useState(false);
 const [deleting, setDeleting] = useState<{id:string;name:string}|null>(null);
 const [page,setPage]=useState(1),[size,setSize]=useState(10),[editing,setEditing]=useState<string|null>(null),[message,setMessage]=useState(""),[selected,setSelected]=useState<string[]>([]);
 const scholarships=useQuery({queryKey:["osas","scholarship-options"],queryFn:()=>apiRequest<PageResult<{id:string;name:string}>>("/osas/scholarships?pageSize=50")});
 const query=useQuery({queryKey:["osas","announcements",page,size],queryFn:()=>apiRequest<PageResult<Announcement>>(`/osas/announcements/manage?page=${page}&pageSize=${size}`),enabled:!!user?.roles.includes("Osas")});
 const {register,handleSubmit,reset,formState:{errors,isSubmitting}}=useForm<Values>({resolver:zodResolver(schema),defaultValues:defaults});
 if(!loading&&!user?.roles.includes("Osas"))return <Navigate to="/scholarships" replace/>;
 async function deleteSelected() {
   const ids = selected.filter(id => query.data?.items.some(item => item.id === id));
   const failed: string[] = [];
   for (const id of ids) { try { await apiRequest(`/osas/announcements/${id}`, { method: "DELETE" }); } catch { failed.push(id); } }
   setSelected(failed);
   await cache.invalidateQueries({ queryKey: ["osas", "announcements"] });
   await cache.invalidateQueries({ queryKey: ["announcements"] });
   if (failed.length) throw new Error(`${ids.length - failed.length} deleted; ${failed.length} could not be deleted. Retry the remaining selection.`);
   setMessage(`${ids.length} announcements deleted.`);
 }
 function edit(item:Announcement){setEditing(item.id);reset({title:item.title,provider:item.provider,category:item.category as Values["category"],summary:item.summary,context:item.context,officialUrl:item.officialUrl,scholarshipId:item.scholarshipId??"",toConfirm:item.toConfirm.join("\n"),suggestedActions:item.suggestedActions.join("\n")});document.getElementById("announcement-editor")?.scrollIntoView({behavior:"smooth"});}
 async function submit(values:Values){setMessage("");const payload={...values,scholarshipId:values.scholarshipId||null,toConfirm:values.toConfirm.split("\n").map(x=>x.trim()).filter(Boolean),suggestedActions:values.suggestedActions.split("\n").map(x=>x.trim()).filter(Boolean)};
  try{await apiRequest(editing?`/osas/announcements/${editing}`:"/osas/announcements",{method:editing?"PUT":"POST",body:JSON.stringify(payload)});reset(defaults);setEditing(null);setMessage("Announcement saved.");await cache.invalidateQueries({queryKey:["osas","announcements"]});await cache.invalidateQueries({queryKey:["announcements"]});}
  catch(cause){setMessage(cause instanceof Error?cause.message:"Unable to save announcement.");}}
 async function remove(id:string){await apiRequest<void>(`/osas/announcements/${id}`,{method:"DELETE"});setMessage("Announcement deleted.");await cache.invalidateQueries({queryKey:["osas","announcements"]});}
 return <main id="main-content" className="mx-auto max-w-6xl px-4 pb-20 pt-9 sm:px-6"><h1 className="font-heading text-2xl font-semibold">Manage announcements</h1><p className="mt-2 text-sm text-muted">Official-source notices with an optional scholarship association. Changes are audit logged.</p>
  {message&&<p role="status" className="mt-5 text-sm text-muted">{message}</p>}
  <div className="mt-10 grid items-start gap-12 lg:grid-cols-5"><section className="lg:col-span-3"><div className="flex justify-between gap-4"><h2 className="text-base font-semibold">Published notices</h2><div className="flex items-center gap-3"><span className="font-mono text-xs text-muted">{selected.length} selected</span>{selected.length > 0 && <Button variant="dangerOutline" size="sm" disabled={!selected.length} onClick={()=>setBatchDeleting(true)}><Trash2 size={15}/>Delete selected</Button>}</div></div>
   {query.isPending?<div className="mt-5 h-32 bg-surface-muted" aria-label="Loading announcements"/>:query.isError?<p role="alert" className="mt-5">Could not load announcements. <Button size="sm" variant="outline" onClick={()=>void query.refetch()}>Retry</Button></p>:<><div className="mt-5 divide-y divide-border border-y border-border">{query.data.items.length===0&&<p className="py-6 text-sm text-muted">No announcements yet. Use the editor to publish one.</p>}{query.data.items.map(item=><article key={item.id} className="flex flex-wrap items-center gap-3 py-4"><input className="size-4 accent-accent" type="checkbox" aria-label={`Select announcement ${item.title}`} checked={selected.includes(item.id)} onChange={e=>setSelected(ids=>e.target.checked?[...ids,item.id]:ids.filter(id=>id!==item.id))}/><div className="min-w-0 flex-1"><p className="text-sm font-medium">{item.title}</p><p className="mt-1 text-xs text-muted">{item.provider} · {item.category} {item.isSample?"· Sample":""}</p></div><div className="flex gap-2"><Button variant="outline" size="icon" aria-label={`Edit ${item.title}`} title="Edit announcement" onClick={()=>edit(item)}><Pencil size={16}/></Button><Button variant="dangerOutline" size="icon" aria-label={`Delete ${item.title}`} title="Delete announcement" onClick={()=>setDeleting({id:item.id,name:item.title})}><Trash2 size={16}/></Button></div></article>)}</div><PaginationBar page={page} pageSize={size} total={query.data.total} onPage={n=>{setPage(n);setSelected([]);}} onPageSize={n=>{setPage(1);setSize(n);setSelected([]);}}/></>}
  </section><section id="announcement-editor" className="lg:col-span-2"><h2 className="text-base font-semibold">{editing?"Edit notice":"New announcement"}</h2><form className="mt-6 space-y-4" onSubmit={event=>void handleSubmit(submit)(event)} noValidate>
   {(["title","provider","summary","officialUrl"] as const).map(field=><div key={field}><Label htmlFor={`notice-${field}`}>{field==="officialUrl"?"Official source URL":field=== "summary"?"Short summary":field=== "provider"?"Provider":"Title"}</Label><Input className="mt-2" id={`notice-${field}`} {...register(field)}/>{errors[field]&&<p role="alert" className="mt-1 text-xs text-danger">{errors[field]?.message}</p>}</div>)}
   <div><Label htmlFor="notice-scholarship">Linked scholarship (optional)</Label><select id="notice-scholarship" className="mt-2 h-10 w-full rounded-md border border-border bg-surface px-3 text-sm" {...register("scholarshipId")}><option value="">General announcement</option>{scholarships.data?.items.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>{scholarships.isError&&<p role="alert" className="mt-2 text-xs">Scholarships could not be loaded. <button className="text-accent" type="button" onClick={()=>void scholarships.refetch()}>Retry</button></p>}</div>
   <div><Label htmlFor="notice-category">Category</Label><select id="notice-category" className="mt-2 h-10 w-full rounded-md border border-border bg-surface px-3" {...register("category")}><option value="advisory">Advisory</option><option value="intake">Application intake</option><option value="requirements">Requirements update</option></select></div>
   {(["context","toConfirm","suggestedActions"] as const).map(field=><div key={field}><Label htmlFor={`notice-${field}`}>{field==="context"?"Full notice":field==="toConfirm"?"Details to confirm (one per line)":"Next steps (one per line)"}</Label><textarea id={`notice-${field}`} rows={3} className="mt-2 w-full rounded-md border border-border bg-surface p-3 text-sm" {...register(field)}/>{errors[field]&&<p role="alert" className="mt-1 text-xs text-danger">{errors[field]?.message}</p>}</div>)}
   <div className="flex gap-2"><Button type="submit" disabled={isSubmitting}>{editing?"Save changes":"Publish notice"}</Button>{editing&&<Button type="button" variant="outline" onClick={()=>{setEditing(null);reset(defaults);}}>Cancel</Button>}</div></form></section></div>
 <ConfirmationModal open={!!deleting} title="Confirm deletion" description={`Delete “${deleting?.name ?? ""}”? This cannot be undone.`} onClose={()=>setDeleting(null)} onConfirm={()=>deleting ? remove(deleting.id) : undefined}/>
 <ConfirmationModal open={batchDeleting} title="Delete selected announcements?" description="The selected records will be permanently deleted. This cannot be undone." onClose={()=>setBatchDeleting(false)} onConfirm={deleteSelected} confirmLabel="Delete selected"/>
</main>;
}
