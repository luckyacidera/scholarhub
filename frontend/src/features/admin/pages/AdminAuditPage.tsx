import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../../app/AuthProvider";
import { apiRequest, type PageResult } from "../../../lib/api/client";
import { PaginationBar } from "../../../components/PaginationBar";
import { Button } from "../../../components/ui/button";
import { Download } from "lucide-react";
type AuditEntry={id:number;actorId:string;action:string;resourceId:string;atUtc:string};
export function AdminAuditPage(){
 const {user,loading}=useAuth();const [page,setPage]=useState(1),[size,setSize]=useState(10),[selected,setSelected]=useState<number[]>([]);
 const entries=useQuery({queryKey:["admin","audit",page,size],queryFn:()=>apiRequest<PageResult<AuditEntry>>(`/admin/audit/paged?page=${page}&pageSize=${size}`),enabled:!!user?.roles.includes("Admin")});
 if(!loading&&!user?.roles.includes("Admin"))return <Navigate to="/scholarships" replace/>;
 return <main id="main-content" className="mx-auto max-w-6xl px-4 pb-20 pt-9 sm:px-6"><div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="font-heading text-2xl font-semibold">Audit log</h1><p className="mt-2 text-sm text-muted">Historical record of account and content changes.</p></div><Button asChild variant="outline"><a href="/api/admin/audit/export" download="scholarhub-audit-log.csv"><Download size={16}/>Export CSV</a></Button></div>
 {entries.isPending?<div className="mt-8 h-32 bg-surface-muted" aria-label="Loading audit history"/>:entries.isError?<p role="alert" className="mt-8">Unable to load audit history. <Button variant="outline" onClick={()=>void entries.refetch()}>Retry</Button></p>:<><div className="mt-8 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b border-border text-xs text-muted"><tr><th className="py-3 pr-4">Select</th><th className="py-3 pr-4">Time</th><th className="py-3 pr-4">Action</th><th className="py-3 pr-4">Actor ID</th><th className="py-3">Resource ID</th></tr></thead><tbody className="divide-y divide-border">{entries.data.items.map(item=><tr key={item.id}><td className="py-4 pr-4"><input type="checkbox" className="size-4 accent-accent" aria-label={`Select audit event ${item.id}`} checked={selected.includes(item.id)} onChange={e=>setSelected(ids=>e.target.checked?[...ids,item.id]:ids.filter(id=>id!==item.id))}/></td><td className="whitespace-nowrap py-4 pr-4 font-mono text-xs">{new Date(item.atUtc).toLocaleString("en-PH")}</td><td className="py-4 pr-4">{item.action}</td><td className="max-w-36 break-all py-4 pr-4 text-xs text-muted">{item.actorId}</td><td className="max-w-36 break-all py-4 text-xs text-muted">{item.resourceId}</td></tr>)}</tbody></table>{entries.data.items.length===0&&<p className="py-6 text-sm text-muted">No audit entries recorded.</p>}</div><p className="mt-3 text-xs text-muted">{selected.length} row(s) selected for review.</p><PaginationBar page={page} pageSize={size} total={entries.data.total} onPage={n=>{setPage(n);setSelected([]);}} onPageSize={n=>{setPage(1);setSize(n);setSelected([]);}}/></>}
 </main>;
}
