import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest, type PageResult } from "../lib/api/client";
import { useUnreadCount, type Notice } from "../features/operations/api/use-operations";
import { sampleNotifications } from "../features/notifications/sampleNotifications";
import { cn } from "../lib/utils";
import { notificationDestination } from "../features/notifications/notification-destination";

export function NotificationPopover() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const location = useLocation();
  const cache = useQueryClient();
  const unread = useUnreadCount(true);
  const notices = useQuery({ queryKey: ["student", "notifications", 1, 5], enabled: open,
    queryFn: ({ signal }) => apiRequest<PageResult<Notice>>("/notifications?page=1&pageSize=5", { signal }), staleTime: 15_000 });
  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) { if (!root.current?.contains(event.target as Node)) setOpen(false); }
    function escape(event: KeyboardEvent) { if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); } }
    document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);
  async function read(notice: Notice) {
    setOpen(false);
    if (notice.readAtUtc) return;
    try { await apiRequest(`/notifications/${notice.id}/read`, { method: "PUT" });
      await Promise.all([cache.invalidateQueries({ queryKey: ["student", "notifications"] }), cache.invalidateQueries({ queryKey: ["student", "unread-count"] })]);
    } catch { /* The notifications page retains a retryable unread item. */ }
  }
  const preview = import.meta.env.DEV && notices.data?.items.length === 0;
  const visibleNotices = preview ? sampleNotifications : notices.data?.items ?? [];
  return <div ref={root} className="relative">
    <button ref={trigger} type="button" aria-label={`Notifications${unread.data ? `, ${unread.data} unread` : ""}`} aria-expanded={open} aria-controls="notification-preview" onClick={() => setOpen(value => !value)} className="relative flex size-10 items-center justify-center rounded-md text-muted hover:bg-surface-muted hover:text-accent"><Bell size={18}/>{Boolean(unread.data) && <span aria-hidden="true" className="absolute right-1.5 top-1.5 size-2 rounded-full bg-red-500"/>}</button>
    {open && <section id="notification-preview" aria-label="Recent notifications" className="fixed right-4 top-14 z-40 sm:absolute sm:right-0 sm:top-12 w-[min(22rem,calc(100vw-2rem))] border border-border bg-surface shadow-lg">
      <h2 className="border-b border-border px-4 py-3 text-sm font-semibold">Notifications</h2>
      <div className="max-h-80 overflow-y-auto">
        {preview && <p className="border-b border-border px-4 py-2 text-xs text-muted">Sample notifications for layout preview</p>}
        {notices.isPending ? <p role="status" className="p-4 text-sm text-muted">Loading notifications…</p> : notices.isError ? <div className="p-4 text-sm"><p role="alert">Could not load notifications.</p><button type="button" className="mt-2 text-accent" onClick={() => void notices.refetch()}>Retry</button></div> : visibleNotices.length === 0 ? <p className="p-4 text-sm text-muted">No notifications yet.</p> : visibleNotices.map(item => <Link key={item.id} to={notificationDestination(item.relatedPath)} onClick={() => { if (!preview) void read(item); }} className={cn("block border-b border-border px-4 py-3 hover:bg-surface-muted", !item.readAtUtc ? "border-l-2 border-l-accent bg-accent-subtle" : "text-muted")}>
          <p className={cn("flex items-center gap-2 text-xs", !item.readAtUtc ? "font-semibold text-foreground" : "font-medium")}>{!item.readAtUtc && <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-red-500"/>}{item.title}</p><p className="mt-1 line-clamp-2 text-xs leading-5 text-muted">{item.body}</p><time className="mt-1 block text-[11px] text-muted" dateTime={item.createdAtUtc}>{new Date(item.createdAtUtc).toLocaleDateString("en-PH")}</time>
        </Link>)}
      </div>
      <Link className="block border-t border-border px-4 py-3 text-center text-sm font-medium text-accent hover:bg-surface-muted" to="/app/notifications" onClick={() => setOpen(false)}>See all notifications</Link>
    </section>}
  </div>;
}
