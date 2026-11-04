import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, LoaderCircle, Megaphone, Search, X } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { useAnnouncementMessages } from "../api/use-announcement-threads";
import type { AnnouncementThread } from "../types";
import { AnnouncementMessage } from "./AnnouncementMessage";
import { AnnouncementThreadSkeleton } from "../../../components/LoadingSkeletons";
type Props = { thread: AnnouncementThread; showBack: boolean; onBack: () => void };
const date = (value: string | null) => value ? new Date(value).toLocaleDateString("en-PH",{month:"short",day:"numeric",year:"numeric"}) : "Not confirmed";
export function AnnouncementDetail({ thread, showBack, onBack }: Props) {
  const [searchOpen,setSearchOpen]=useState(false); const [search,setSearch]=useState("");
  const query=useAnnouncementMessages(thread.id,search);
  const feed=useRef<HTMLDivElement>(null);const searchInput=useRef<HTMLInputElement>(null);
  const stickToBottom=useRef(true);const initialized=useRef(false);const previousSearch=useRef("");
  const loadingOlder=useRef(false);const olderAnchor=useRef<{height:number;top:number}|null>(null);
  const messages=useMemo(()=>{
    const unique=new Map(query.data?.pages.flatMap(page=>page.items).map(item=>[item.id,item])??[]);
    return [...unique.values()].reverse();
  },[query.data]);
  const signature=messages.map(item=>item.id).join(",");
  useLayoutEffect(()=>{
    const node=feed.current;if(!node||!query.isSuccess)return;
    if(olderAnchor.current){const anchor=olderAnchor.current;node.scrollTop=anchor.top+node.scrollHeight-anchor.height;olderAnchor.current=null;stickToBottom.current=false;}
    else if(previousSearch.current!==query.search){node.scrollTop=query.search?0:node.scrollHeight;previousSearch.current=query.search;}
    else if(!initialized.current||stickToBottom.current){node.scrollTop=query.search?0:node.scrollHeight;}
    initialized.current=true;
  },[signature,query.isSuccess,query.search]);
  async function older(){
    if(loadingOlder.current||query.isFetching||!query.hasNextPage)return;
    loadingOlder.current=true;if(feed.current)olderAnchor.current={height:feed.current.scrollHeight,top:feed.current.scrollTop};
    try{const response=await query.fetchNextPage({cancelRefetch:false});if(response.isError)olderAnchor.current=null;}finally{loadingOlder.current=false;}
  }
  function toggleSearch(){
    if(searchOpen){setSearch("");setSearchOpen(false);}else{setSearchOpen(true);requestAnimationFrame(()=>searchInput.current?.focus());}
  }
  return <section className="flex h-full min-h-0 flex-col" aria-label={`Announcement thread for ${thread.name}`}>
    <header className="shrink-0 border-b border-border px-4 py-4 sm:px-6 sm:py-5">
      {showBack&&<div className="mb-2 flex items-center justify-between gap-2 lg:hidden"><Button variant="ghost" size="sm" onClick={onBack} className="-ml-3 min-w-0 px-3 text-xs"><ArrowLeft size={15} className="shrink-0"/>Back to scholarships</Button><button type="button" aria-label="Search this thread" aria-expanded={searchOpen} aria-controls="thread-search" onClick={toggleSearch} className="flex size-10 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-muted hover:text-accent"><Search size={18}/></button></div>}
      <div className="flex items-start justify-between gap-3"><h2 className="min-w-0 break-words text-base font-semibold leading-5 sm:text-lg sm:leading-7">{thread.name}</h2><button type="button" aria-label="Search this thread" aria-expanded={searchOpen} aria-controls="thread-search" onClick={toggleSearch} className="hidden size-10 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-muted hover:text-accent lg:flex"><Search size={18}/></button></div>
      <dl className="mt-4 grid grid-cols-2 gap-5 text-xs"><div><dt className="text-muted">Applications open</dt><dd className="mt-1.5 font-medium">{date(thread.applicationsOpenAt)}</dd></div><div><dt className="text-muted">Deadline</dt><dd className="mt-1.5 font-medium">{date(thread.deadlineAt)}</dd></div></dl>
    </header>
    {searchOpen&&<div id="thread-search" className="shrink-0 border-b border-border px-5 py-3"><label htmlFor="thread-search-input" className="sr-only">Search announcements in this scholarship</label><div className="relative"><Search size={15} className="absolute left-3 top-3 text-muted"/><Input ref={searchInput} id="thread-search-input" value={search} maxLength={100} className="pl-9 pr-10" onChange={event=>setSearch(event.target.value)} onKeyDown={event=>{if(event.key==="Escape")toggleSearch();}} placeholder="Search this scholarship’s announcements"/><button type="button" aria-label="Close thread search" onClick={toggleSearch} className="absolute right-0 top-0 flex size-10 items-center justify-center text-muted"><X size={15}/></button></div></div>}
    <div ref={feed} role="log" aria-label="Scholarship announcements" aria-live="polite" aria-relevant="additions" aria-busy={query.isPending||query.isFetchingNextPage} className="announcement-thread-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6" onScroll={event=>{const node=event.currentTarget;stickToBottom.current=node.scrollHeight-node.clientHeight-node.scrollTop<64;}}>
      {query.hasNextPage&&<div className="mb-4 text-center"><Button variant="ghost" size="sm" disabled={query.isFetchingNextPage} onClick={()=>void older()}>{query.isFetchingNextPage?<><LoaderCircle size={14} className="animate-spin motion-reduce:animate-none"/>Loading earlier announcements…</>:"Earlier announcements"}</Button></div>}
      {query.isFetchNextPageError&&<p role="alert" className="mb-4 text-xs text-danger">Earlier announcements could not be loaded. Try again.</p>}
      {query.isPending?<AnnouncementThreadSkeleton/>:query.isError&&!query.data?<div className="py-8"><p role="alert" className="text-sm text-muted">Announcements could not be loaded.</p><Button variant="outline" size="sm" className="mt-3" onClick={()=>void query.refetch()}>Retry</Button></div>:!messages.length?<div className="flex min-h-60 flex-col items-center justify-center gap-3 px-5 text-center"><Megaphone size={25} strokeWidth={1.5} className="text-muted"/><p className="text-sm font-medium">{query.search?"No matching announcements":"No announcements yet"}</p><p className="max-w-xs text-xs leading-5 text-muted">{query.search?"Try another keyword or close search to see all announcements.":"Published updates from the scholarship office will appear here for everyone."}</p></div>:<>
        {query.search&&<p className="mb-3 text-xs text-muted">{query.data?.pages[0]?.total??0} matching announcements</p>}
        {messages.map(message=><AnnouncementMessage key={message.id} message={message} threadId={thread.id} account={query.account}/>)}
      </>}
    </div>
  </section>;
}
