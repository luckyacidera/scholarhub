import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { apiRequest, type PageResult } from "../../../lib/api/client";
import { Button } from "../../../components/ui/button";
import { PaginationBar } from "../../../components/PaginationBar";
import { ConfirmationModal } from "../../../components/ConfirmationModal";

type Announcement={id:string;title:string;provider:string;summary:string;category:string;scholarshipId:string|null;publishedAt:string|null};
export function OfficerAnnouncementListPage(){
  const cache=useQueryClient();const [page,setPage]=useState(1);const [size,setSize]=useState(10);const [selected,setSelected]=useState<string[]>([]);const [deleting,setDeleting]=useState<string[]|null>(null);const [error,setError]=useState("");const [message,setMessage]=useState("");
  const query=useQuery({queryKey:["osas","announcements",page,size],queryFn:()=>apiRequest<PageResult<Announcement>>(`/osas/announcements/manage?page=${page}&pageSize=${size}`)});
  async function remove(){if(!deleting)return;setError("");try{for(const id of deleting)await apiRequest(`/osas/announcements/${id}`,{method:"DELETE"});setSelected([]);setDeleting(null);setMessage(`${deleting.length} announcement${deleting.length===1?"":"s"} deleted.`);await cache.invalidateQueries({queryKey:["osas","announcements"]});await cache.invalidateQueries({queryKey:["announcements"]});}catch(cause){setError(cause instanceof Error?cause.message:"Could not delete announcements.");}}
  const rows=query.data?.items??[];
  return <main id="main-content" className="mx-auto max-w-6xl px-4 pb-20 pt-9 sm:px-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-semibold">Your announcements</h1><p className="mt-2 text-sm text-muted">Updates for scholarships assigned to you.</p></div><Button asChild><Link to="/osas/announcements/new"><Plus size={16}/>New announcement</Link></Button></div>
    {message&&<p role="status" className="mt-5 text-sm text-success">{message}</p>}{error&&<p role="alert" className="mt-5 text-sm text-danger">{error}</p>}
    {query.isPending?<p className="mt-8 text-sm">Loading announcements…</p>:query.isError?<p className="mt-8 text-sm">Could not load announcements. <button className="text-accent" onClick={()=>void query.refetch()}>Retry</button></p>:<><div className="mt-8 flex justify-between gap-3"><span className="text-xs text-muted">{query.data.total} announcements</span>{selected.length>0&&<Button variant="dangerOutline" size="sm" onClick={()=>setDeleting(selected)}><Trash2 size={15}/>Delete selected</Button>}</div><div className="mt-3 divide-y divide-border border-y border-border">{rows.map(item=><div key={item.id} className="flex items-center gap-3 py-4"><input type="checkbox" aria-label={`Select ${item.title}`} className="size-4 accent-accent" checked={selected.includes(item.id)} onChange={event=>setSelected(ids=>event.target.checked?[...ids,item.id]:ids.filter(id=>id!==item.id))}/><div className="min-w-0 flex-1"><p className="text-sm font-medium">{item.title}</p><p className="mt-1 text-xs text-muted">{item.category} · {item.publishedAt?new Date(item.publishedAt).toLocaleDateString("en-PH"):"Unpublished"}</p></div><Button asChild size="icon" variant="outline" title="Edit announcement"><Link aria-label={`Edit ${item.title}`} to={`/osas/announcements/${item.id}/edit`}><Pencil size={16}/></Link></Button><Button size="icon" variant="dangerOutline" aria-label={`Delete ${item.title}`} onClick={()=>setDeleting([item.id])}><Trash2 size={16}/></Button></div>)}{rows.length===0&&<p className="py-8 text-sm text-muted">No announcements yet.</p>}</div><PaginationBar page={page} pageSize={size} total={query.data.total} onPage={next=>{setPage(next);setSelected([]);}} onPageSize={next=>{setPage(1);setSize(next);setSelected([]);}}/></>}
    <ConfirmationModal open={!!deleting} title="Delete announcements?" description="Selected announcements will be permanently deleted." onClose={()=>setDeleting(null)} onConfirm={remove} confirmLabel="Delete"/>
  </main>;
}
