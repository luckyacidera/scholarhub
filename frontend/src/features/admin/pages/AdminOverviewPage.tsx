import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "../../../lib/api/client";
import { Link, Navigate } from "react-router-dom";
import { Activity, Shield, Users, ScrollText } from "lucide-react";
import { useAuth } from "../../../app/AuthProvider";
import { useAdminOverview } from "../../operations/api/use-operations";
import { Button } from "../../../components/ui/button";
export function AdminOverviewPage(){
 const {user,loading}=useAuth();const overview=useAdminOverview();
 const activity=useQuery({queryKey:["admin","activity"],queryFn:()=>apiRequest<{id:number;actorId:string;action:string;resourceId:string;atUtc:string}[]>("/admin/activity")});
 if(!loading&&!user?.roles.includes("Admin"))return <Navigate to="/scholarships" replace/>;
 return <main id="main-content" className="mx-auto max-w-6xl px-4 pb-20 pt-9 sm:px-6"><h1 className="font-heading text-2xl font-semibold">Administration</h1><p className="mt-2 text-sm text-muted">Account security, role assignments, publishing oversight, and audit history.</p>
 {overview.isPending?<div className="mt-9 h-28 bg-surface-muted" aria-label="Loading administration metrics"/>:overview.isError?<p role="alert" className="mt-9">Unable to load overview. <Button variant="outline" size="sm" onClick={()=>void overview.refetch()}>Retry</Button></p>:<div className="mt-9 grid grid-cols-2 gap-6 border-y border-border py-6 sm:grid-cols-5">{[
   ["Users",overview.data.users],["Scholarships",overview.data.scholarships],["Published",overview.data.published],["Open inquiries",overview.data.openQuestions],["Notifications",overview.data.notifications]
 ].map(([label,count])=><div key={label}><p className="text-xs text-muted">{label}</p><p className="mt-2 font-heading text-2xl font-semibold tabular-nums">{count}</p></div>)}</div>}
 <div className="mt-12 grid gap-8 sm:grid-cols-3"><Link to="/admin/users" className="border-t border-border pt-5 hover:text-accent"><Users size={20} strokeWidth={1.5}/><h2 className="mt-4 text-base font-semibold">User management</h2><p className="mt-2 text-sm leading-6 text-muted">Review accounts, assign permissions, lock or unlock access.</p></Link><Link to="/admin/audit" className="border-t border-border pt-5 hover:text-accent"><ScrollText size={20} strokeWidth={1.5}/><h2 className="mt-4 text-base font-semibold">Audit log</h2><p className="mt-2 text-sm leading-6 text-muted">Inspect administrative and publishing actions with timestamps.</p></Link><Link to="/admin/audit" className="border-t border-border pt-5 hover:text-accent"><Shield size={20} strokeWidth={1.5}/><h2 className="mt-4 text-base font-semibold">Content oversight</h2><p className="mt-2 text-sm leading-6 text-muted">Review recorded publishing and account changes.</p></Link></div>
 <section className="mt-10"><div className="flex items-center justify-between"><h2 className="text-base font-semibold">Recent officer activity</h2><Link className="text-xs text-accent" to="/admin/audit">View audit logs</Link></div>
 {activity.isPending?<p className="mt-4 text-sm text-muted">Loading activity…</p>:activity.isError?<p role="alert" className="mt-4 text-sm">Activity unavailable. <button className="text-accent" onClick={()=>void activity.refetch()}>Retry</button></p>:<ul className="mt-4 divide-y divide-border border-y border-border">{activity.data.map(item=><li key={item.id} className="flex flex-wrap justify-between gap-3 py-4 text-xs"><span><span className="font-medium">{item.action}</span><span className="ml-3 text-muted">Officer {item.actorId}</span></span><time dateTime={item.atUtc} className="font-mono text-muted">{new Date(item.atUtc).toLocaleString("en-PH")}</time></li>)}{activity.data.length===0&&<li className="py-5 text-sm text-muted">No officer activity recorded yet.</li>}</ul>}
 </section>
 <div className="mt-10 flex items-start gap-3 border-t border-border pt-5"><Activity size={18} strokeWidth={1.5}/><p className="text-xs leading-5 text-muted">Operational metrics show database totals, not a hosting-monitoring service. Configure external backups, alerting, and disaster recovery before production.</p></div>
 </main>;
}
