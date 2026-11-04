import { useEffect, useMemo, useRef } from "react";
import { Search, LoaderCircle, Megaphone } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { Input } from "../../../components/ui/input";
import { Button } from "../../../components/ui/button";
import { cn } from "../../../lib/utils";
import { useAnnouncementThreads, useLinkedAnnouncementThread } from "../api/use-announcement-threads";
import { AnnouncementDetail } from "../components/AnnouncementDetail";
import { useMobileDrawerMotion } from "../../../components/useMobileDrawerMotion";
import { AnnouncementChannelsSkeleton, AnnouncementThreadSkeleton } from "../../../components/LoadingSkeletons";
import { useTrackedScholarships } from "../../../app/TrackedScholarshipsProvider";
export function AnnouncementsPage() {
  const [params,setParams]=useSearchParams();const search=(params.get("search")??"").slice(0,100);const selectedId=params.get("selected");
  const { tracked } = useTrackedScholarships();
  const query=useAnnouncementThreads(search);
  const channels=useMemo(()=>[...new Map(query.data?.pages.flatMap(page=>page.items).map(thread=>[thread.id,thread])??[]).values()].sort((a,b)=>Number(Boolean(tracked[b.id]))-Number(Boolean(tracked[a.id]))),[query.data,tracked]);
  const linked=useLinkedAnnouncementThread(selectedId,Boolean(selectedId&&!channels.some(thread=>thread.id===selectedId)));
  const selected=channels.find(thread=>thread.id===selectedId)??(selectedId?linked.data:channels[0]);
  const showMobileDetail=Boolean(selectedId);const workspace=useRef<HTMLDivElement>(null);const loadingMore=useRef(false);
  const { closing: detailClosing, requestClose: closeDetail } = useMobileDrawerMotion(showMobileDetail, () => choose(null));
  useEffect(()=>{
    const node=workspace.current;if(!node)return;
    let frame=0;
    const resize=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>node.style.setProperty("--announcement-top",`${Math.max(64,node.getBoundingClientRect().top)}px`));};
    resize();window.addEventListener("resize",resize);window.addEventListener("scroll",resize,{passive:true});
    const observer=new ResizeObserver(resize);observer.observe(document.getElementById("main-content")!);
    return()=>{cancelAnimationFrame(frame);window.removeEventListener("resize",resize);window.removeEventListener("scroll",resize);observer.disconnect();};
  },[]);
  function choose(id:string|null){setParams(current=>{const next=new URLSearchParams(current);if(id)next.set("selected",id);else next.delete("selected");return next;});}
  async function more(){if(loadingMore.current||query.isFetching||!query.hasNextPage)return;loadingMore.current=true;try{await query.fetchNextPage({cancelRefetch:false});}finally{loadingMore.current=false;}}
  return <main id="main-content" className="mx-auto max-w-6xl px-4 pb-4 pt-8 sm:px-6 sm:pt-10">
    <div className="mb-6"><h1 className="text-2xl font-semibold leading-8 tracking-tight">Announcements</h1><p className="mt-2 text-sm text-muted">Updates from the scholarship office, organized by scholarship.</p></div>
    <div ref={workspace} className="announcement-workspace grid min-w-0 grid-cols-1 border border-border bg-surface lg:grid-cols-5">
      <section aria-label="Scholarship announcement channels" className="flex min-h-0 min-w-0 flex-col lg:col-span-2 lg:border-r lg:border-border">
        <div className="shrink-0 border-b border-border p-4"><label htmlFor="channel-search" className="sr-only">Search scholarship channels</label><div className="relative"><Search size={15} className="absolute left-3 top-3 text-muted"/><Input id="channel-search" value={search} maxLength={100} onChange={event=>setParams(current=>{const next=new URLSearchParams(current);if(event.target.value)next.set("search",event.target.value);else next.delete("search");next.delete("selected");return next;},{replace:true})} className="pl-9" placeholder="Search scholarships or announcements"/></div></div>
        <div className="announcement-thread-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {query.isPending?<AnnouncementChannelsSkeleton/>:query.isError&&!query.data?<div className="p-5"><p role="alert" className="text-sm">Scholarships could not be loaded.</p><Button variant="outline" className="mt-3" size="sm" onClick={()=>void query.refetch()}>Retry</Button></div>:!channels.length?<p className="p-5 text-sm text-muted">No scholarships match your search.</p>:<ul>{channels.map(thread=><li key={thread.id} className="border-b border-border"><button type="button" onClick={()=>choose(thread.id)} aria-current={selected?.id===thread.id?"true":undefined} aria-label={`Open announcements for ${thread.name}`} className={cn("min-h-20 w-full px-5 py-4 text-left hover:bg-surface-muted focus-visible:outline-offset-[-2px]",selected?.id===thread.id&&"bg-accent-subtle")}><span className="block text-sm font-semibold leading-5">{thread.name}</span>{thread.latestTitle?<span className="mt-2 block truncate text-xs text-muted">{thread.latestTitle}</span>:<span className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted"><Megaphone size={12}/>No announcements yet</span>}</button></li>)}</ul>}
          {query.hasNextPage&&<div className="p-4 text-center"><Button size="sm" variant="ghost" disabled={query.isFetchingNextPage} onClick={()=>void more()}>{query.isFetchingNextPage?<><LoaderCircle size={14} className="animate-spin"/>Loading…</>:query.isFetchNextPageError?"Retry loading scholarships":"More scholarships"}</Button></div>}
        </div>
      </section>
      {showMobileDetail&&<button type="button" className={cn("mobile-drawer-backdrop",detailClosing&&"mobile-drawer-backdrop--closing")} onClick={closeDetail} aria-label="Close announcement thread"/>}
      <div className={cn("min-h-0 min-w-0 lg:col-span-3",!showMobileDetail&&"hidden lg:block",showMobileDetail&&"mobile-detail-drawer",detailClosing&&"mobile-detail-drawer--closing")}>
        {selected?<AnnouncementDetail key={selected.id} thread={selected} showBack={showMobileDetail} onBack={closeDetail}/>:selectedId&&linked.isError?<div className="p-6"><p role="alert" className="text-sm">This announcement channel is unavailable.</p><Button size="sm" variant="outline" className="mt-4" onClick={()=>choose(null)}>Back to scholarships</Button></div>:query.isPending||linked.isFetching?<AnnouncementThreadSkeleton header/>:<p className="p-6 text-sm text-muted">Choose a scholarship to see its announcements.</p>}
      </div>
    </div>
  </main>;
}
