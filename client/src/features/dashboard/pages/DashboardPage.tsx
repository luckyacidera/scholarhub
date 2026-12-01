import { ScholarshipRow } from "../../scholarships/components/ScholarshipRow";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Bell, CalendarClock, ClipboardCheck, Compass, ListChecks } from "lucide-react";
import { useAuth } from "../../../app/AuthProvider";
import { useTrackedScholarships } from "../../../app/TrackedScholarshipsProvider";
import { useOverview } from "../../operations/api/use-operations";
import { apiRequest, type PageResult } from "../../../lib/api/client";
import { DeadlineLabel } from "../../../components/DeadlineLabel";
import { Button } from "../../../components/ui/button";
import type { Scholarship } from "../../scholarships/types";
import { StatTile } from "../components/StatTile";

export function DashboardPage() {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const { tracked, stopTracking } = useTrackedScholarships();
  const overview = useOverview();
  const scholarships = useQuery({ queryKey: ["dashboard", "scholarships"], queryFn: () => apiRequest<PageResult<Scholarship>>("/scholarships?pageSize=50") });
  if (!loading && !user?.authenticated) return <Navigate to="/login" replace />;
  const upcoming = (scholarships.data?.items ?? []).filter(s => tracked[s.id] && s.deadlineAt && new Date(s.deadlineAt).getTime() >= Date.now())
    .sort((a,b) => new Date(a.deadlineAt!).getTime() - new Date(b.deadlineAt!).getTime()).slice(0, 5);
  return <main id="main-content" className="mx-auto max-w-6xl px-4 pb-20 pt-9 sm:px-6">
    <div className="space-y-4 sm:flex sm:items-start sm:justify-between sm:gap-4 sm:space-y-0"><div><h1 className="font-heading text-2xl font-semibold">Dashboard</h1><p className="mt-2 text-sm text-muted">Track preparation, updates, and upcoming deadlines.</p></div>
      <Button asChild className="h-10 w-full sm:w-auto"><Link to="/scholarships"><Compass size={16} strokeWidth={1.5}/> Browse scholarships</Link></Button></div>
    {overview.isPending ? <div className="dashboard-stats mt-4 grid grid-cols-2 gap-2 md:grid-cols-4" aria-label="Loading overview">{[1,2,3,4].map(i=><div key={i} className="dashboard-stat-tile h-12 animate-pulse rounded-xl motion-reduce:animate-none"/>)}</div> : overview.isError ? <p role="alert" className="mt-4 text-sm">Unable to load your dashboard. <Button variant="outline" size="sm" onClick={() => void overview.refetch()}>Retry</Button></p> : <div className="dashboard-stats mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
      <StatTile label="Due soon" value={overview.data.upcomingDeadlines} icon={CalendarClock} highlight/>
      <StatTile label="Tracked" value={overview.data.tracked} icon={ListChecks}/>
      <StatTile label="Preparing" value={overview.data.preparing} icon={ClipboardCheck}/>
      <StatTile label="Unread" value={overview.data.unreadNotifications} icon={Bell}/>
    </div>}
    <section className="mt-10"><div className="flex items-center justify-between gap-3"><h2 className="text-base font-semibold">Checklist progress</h2><Link to="/app/tracked" className="text-xs text-accent">View all tracked</Link></div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">{(scholarships.data?.items ?? []).filter(s => tracked[s.id]).slice(0, 4).map(s => <ScholarshipRow key={s.id} scholarship={s} selected={false} tracked onSelect={() => navigate(`/app/tracked?selected=${s.id}`)} onToggleTracking={() => stopTracking(s.id)}/>)}</ul>
      {scholarships.isSuccess && !Object.keys(tracked).length && <p className="mt-4 text-sm text-muted">Track a scholarship to start preparing your eligibility and document checklists.</p>}
    </section>
    <div className="mt-12 grid gap-12 lg:grid-cols-5"><section className="lg:col-span-3"><div className="flex items-center justify-between"><h2 className="text-base font-semibold">Upcoming deadlines</h2><Link to="/app/tracked" className="text-xs text-accent">Tracked list</Link></div>
      {scholarships.isPending && <div className="mt-4 h-24 bg-surface-muted" aria-label="Loading deadlines"/>}
      {scholarships.isError && <p role="alert" className="mt-4 text-sm">Could not load deadlines. <button className="text-accent underline" onClick={() => void scholarships.refetch()}>Retry</button></p>}
      {!scholarships.isPending && !scholarships.isError && (upcoming.length === 0 ? <p className="mt-5 border-t border-border pt-5 text-sm text-muted">No confirmed upcoming deadlines among tracked scholarships. <Link className="text-accent" to="/scholarships">Explore listings</Link></p> : <div className="mt-4 divide-y divide-border border-y border-border">{upcoming.map(s=><div key={s.id} className="py-4"><p className="text-sm font-medium">{s.name}</p><p className="mt-1 text-xs text-muted">{s.provider}</p><div className="mt-2 text-xs"><DeadlineLabel date={s.deadlineAt}/></div></div>)}</div>)}
    </section><aside className="lg:col-span-2"><h2 className="text-base font-semibold">Your next steps</h2><div className="mt-4 divide-y divide-border border-y border-border"><Link className="flex min-h-14 items-center gap-3 text-sm hover:text-accent" to="/eligibility"><ClipboardCheck size={17}/> Review possible eligibility</Link><Link className="flex min-h-14 items-center gap-3 text-sm hover:text-accent" to="/app/notifications"><Bell size={17}/> Review notifications</Link><Link className="flex min-h-14 items-center gap-3 text-sm hover:text-accent" to="/app/questions"><ListChecks size={17}/> View scholarship inquiries</Link></div><p className="mt-5 text-xs leading-5 text-muted">ScholarHub cannot decide final eligibility or confirm a provider's application status.</p></aside></div>
  </main>;
}
