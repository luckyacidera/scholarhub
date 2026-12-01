import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useStudentQuestionCounts, useStudentQuestions, type StudentQuestionStatusFilter } from "../../operations/api/use-operations";
import { PaginationBar } from "../../../components/PaginationBar";
import { InquiryTableSkeleton } from "../../../components/LoadingSkeletons";
import { Button } from "../../../components/ui/button";
import { InquiryTable } from "../components/InquiryTable";
import { MobileInquiryList } from "../components/MobileInquiryList";
import { InquiryComposeDrawer } from "../components/InquiryComposeDrawer";

const filters: { value: StudentQuestionStatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "answered", label: "Answered" },
];

export function StudentQuestionsPage() {
  const [params, setParams] = useSearchParams();
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(10);
  const rawStatus = params.get("status");
  const status: StudentQuestionStatusFilter = rawStatus === "pending" || rawStatus === "answered" ? rawStatus : "all";
  const inquiries = useStudentQuestions(page, size, status);
  const counts = useStudentQuestionCounts();
  const composing = params.get("compose") === "1" || Boolean(params.get("scholarshipId"));
  function chooseStatus(nextStatus: StudentQuestionStatusFilter) {
    setPage(1);
    setParams(current => {
      const next = new URLSearchParams(current);
      if (nextStatus === "all") next.delete("status"); else next.set("status", nextStatus);
      return next;
    });
  }
  function close() { setParams(current => { const next = new URLSearchParams(current); next.delete("compose"); next.delete("scholarshipId"); return next; }, { replace: true }); }
  const countFor = (value: StudentQuestionStatusFilter) => counts.data?.[value] ?? (status === value ? inquiries.data?.total : undefined);
  return <main id="main-content" className="mx-auto max-w-6xl px-4 pb-16 pt-5 sm:px-6 sm:pt-9">
    <div className="flex items-center justify-between gap-4"><h1 className="text-2xl font-semibold">Questions</h1><Button aria-label="New inquiry" className="size-10 px-0 sm:w-auto sm:px-4" onClick={() => setParams(current => { const next = new URLSearchParams(current); next.set("compose", "1"); return next; })}><Plus size={18}/><span className="hidden sm:inline">New inquiry</span></Button></div>
    <nav aria-label="Question status filters" className="sticky top-14 z-10 -mx-4 mt-3 flex gap-5 border-b border-border bg-background px-4 sm:static sm:-mx-6 sm:mt-6 sm:px-6">
      {filters.map(filter => <button key={filter.value} type="button" aria-current={status === filter.value ? "page" : undefined} onClick={() => chooseStatus(filter.value)} className={`flex min-h-11 items-center gap-1 border-b-2 text-xs font-medium transition-colors ${status === filter.value ? "border-foreground text-foreground" : "border-transparent text-muted hover:text-foreground"}`}>
        {filter.label}<span className="tabular-nums text-muted">{countFor(filter.value) ?? "–"}</span>
      </button>)}
    </nav>
    {inquiries.isPending ? <><div className="hidden sm:block"><InquiryTableSkeleton/></div><div role="status" aria-label="Loading inquiries" className="-mx-4 animate-pulse divide-y divide-border border-b border-border sm:hidden motion-reduce:animate-none">{[1,2,3].map(value => <div key={value} className="flex gap-3 px-4 py-5"><span className="size-2 rounded-full bg-surface-muted"/><div className="flex-1 space-y-3"><div className="h-4 w-3/4 rounded-sm bg-surface-muted"/><div className="h-3 w-1/2 rounded-sm bg-surface-muted"/></div></div>)}</div></> : inquiries.isError ? <p role="alert" className="mt-8 text-sm">Could not load your inquiries. <Button variant="outline" size="sm" onClick={() => void inquiries.refetch()}>Retry</Button></p> : <>
      <MobileInquiryList items={inquiries.data.items}/>
      {inquiries.data.total > size && <div className="mt-4 flex items-center justify-between gap-3 text-xs text-muted sm:hidden"><button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)} className="flex min-h-10 items-center gap-1 disabled:opacity-40"><ChevronLeft size={16}/>Previous</button><span className="tabular-nums">{page} / {Math.ceil(inquiries.data.total / size)}</span><button type="button" aria-label="Next page" disabled={page * size >= inquiries.data.total} onClick={() => setPage(page + 1)} className="flex min-h-10 items-center gap-1 disabled:opacity-40">Next<ChevronRight size={16}/></button></div>}
      <div className="hidden sm:block"><InquiryTable items={inquiries.data.items} basePath="/app/questions"/><div className="-mt-24"><PaginationBar page={page} pageSize={size} total={inquiries.data.total} onPage={setPage} onPageSize={n => { setPage(1); setSize(n); }}/></div></div>
    </>}
    {composing && <InquiryComposeDrawer scholarshipId={params.get("scholarshipId") ?? ""} onClose={close}/>}
  </main>;
}
