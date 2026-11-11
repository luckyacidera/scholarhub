import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, Navigate } from "react-router-dom";
import { Bell, Check } from "lucide-react";
import { useAuth } from "../../../app/AuthProvider";
import { useNotifications } from "../../operations/api/use-operations";
import { apiRequest } from "../../../lib/api/client";
import { PaginationBar } from "../../../components/PaginationBar";
import { Button } from "../../../components/ui/button";
import { sampleNotifications } from "../sampleNotifications";
import { cn } from "../../../lib/utils";
import { notificationDestination } from "../notification-destination";

export function NotificationsPage() {
  const { user, loading } = useAuth();
  const cache = useQueryClient();
  const [page,setPage]=useState(1),[size,setSize]=useState(10),[error,setError]=useState("");
  const data=useNotifications(page,size);
  const preview = import.meta.env.DEV && data.data?.items.length === 0;
  const visibleNotices = preview ? sampleNotifications : data.data?.items ?? [];
  if(!loading&&!user?.authenticated)return <Navigate to="/login" replace/>;
  async function markRead(id:string) {
    setError("");try { await apiRequest<void>(`/notifications/${id}/read`,{method:"PUT"});
      await cache.invalidateQueries({queryKey:["student","notifications"]});
      await cache.invalidateQueries({queryKey:["student","unread-count"]});
    }catch(cause){setError(cause instanceof Error?cause.message:"Could not mark notification read.");}
  }
  return <main id="main-content" className="mx-auto max-w-6xl px-4 pb-20 pt-9 sm:px-6"><div className="flex items-center gap-3"><Bell size={21} strokeWidth={1.5}/><h1 className="font-heading text-2xl font-semibold">Notifications</h1></div>
    <p className="mt-2 text-sm text-muted">Replies and updates related to your scholarship activity.</p>
    <Button asChild variant="outline" className="mt-4"><Link to="/app/profile?section=reminders">Reminder settings</Link></Button>
    {error&&<p role="alert" className="mt-6 text-sm text-danger">{error}</p>}
    {preview && <p className="mt-6 border-y border-border py-2 text-xs text-muted">Sample notifications for layout preview</p>}
    {data.isPending?<div aria-label="Loading notifications" className="mt-8 h-32 bg-surface-muted"/>:data.isError?<p role="alert" className="mt-8 text-sm">Could not load notifications. <Button size="sm" variant="outline" onClick={()=>void data.refetch()}>Retry</Button></p>:<><div className="mt-8 divide-y divide-border border-y border-border">
      {visibleNotices.length===0&&<p className="py-6 text-sm text-muted">No notifications yet. You can review your <Link className="text-accent" to="/app/tracked">tracked scholarships</Link>.</p>}
      {visibleNotices.map(item=><article key={item.id} className={cn("flex items-start gap-3", !item.readAtUtc ? "border-l-2 border-l-accent bg-accent-subtle" : "text-muted")}>
        <Link to={notificationDestination(item.relatedPath)} onClick={() => { if (!preview && !item.readAtUtc) void markRead(item.id); }} aria-label={`Open ${item.title}`} className="min-w-0 flex-1 px-3 py-4 hover:bg-surface-muted focus-visible:outline-offset-[-2px]">
          <p className={cn("flex items-center gap-2 text-xs", !item.readAtUtc ? "font-semibold text-foreground" : "font-medium")}>{!item.readAtUtc&&<span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-red-500"/>}{item.title}</p>
          <p className="mt-1.5 text-xs leading-5 text-muted">{item.body}</p><p className="mt-1.5 font-mono text-[11px] text-muted">{new Date(item.createdAtUtc).toLocaleString("en-PH")}</p>
        </Link>
        {!preview&&!item.readAtUtc&&<Button type="button" variant="outline" size="sm" className="mr-3 mt-4 shrink-0 px-2 text-xs" onClick={()=>void markRead(item.id)}><Check size={14}/> <span className="hidden sm:inline">Mark read</span><span className="sm:hidden">Read</span></Button>}
      </article>)}
    </div><PaginationBar page={page} pageSize={size} total={preview ? visibleNotices.length : data.data.total} onPage={setPage} onPageSize={n=>{setPage(1);setSize(n);}}/></>}
  </main>;
}
