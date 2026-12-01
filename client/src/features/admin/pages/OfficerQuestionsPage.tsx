import { useState } from "react";
import { useOfficerQuestions } from "../../operations/api/use-operations";
import { useQuery } from "@tanstack/react-query";
import { apiRequest, type PageResult } from "../../../lib/api/client";
import type { StudentQuestion } from "../../operations/api/use-operations";
import { PaginationBar } from "../../../components/PaginationBar";
import { InquiryTableSkeleton } from "../../../components/LoadingSkeletons";
import { Button } from "../../../components/ui/button";
import { InquiryTable } from "../../questions/components/InquiryTable";
export function OfficerQuestionsPage({ admin = false }: { admin?: boolean }) {
  const [page, setPage] = useState(1); const [size, setSize] = useState(10); const [status, setStatus] = useState("open");
  const officerInquiries = useOfficerQuestions(status, page, size, !admin);
  const adminInquiries = useQuery({queryKey:["admin","questions",status,page,size],queryFn:()=>apiRequest<PageResult<StudentQuestion>>(`/admin/questions?status=${status}&page=${page}&pageSize=${size}`),enabled:admin});
  const inquiries = admin ? adminInquiries : officerInquiries;
  return <main id="main-content" className="mx-auto max-w-6xl px-4 pb-16 pt-9 sm:px-6">
    <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="text-2xl font-semibold">Inquiries</h1><label className="text-xs">Status<select aria-label="Filter inquiry status" className="ml-3 h-10 border border-border-strong bg-surface px-3 text-sm" value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}><option value="open">Awaiting reply</option><option value="answered">Answered</option><option value="all">All inquiries</option></select></label></div>
    {inquiries.isPending ? <InquiryTableSkeleton/> : inquiries.isError ? <p role="alert" className="mt-8 text-sm">Could not load inquiries. <Button variant="outline" size="sm" onClick={() => void inquiries.refetch()}>Retry</Button></p> : <>
      <InquiryTable items={inquiries.data.items} basePath={admin ? "/admin/questions" : "/osas/questions"}/>
      <div className="-mt-24"><PaginationBar page={page} pageSize={size} total={inquiries.data.total} onPage={setPage} onPageSize={n => { setPage(1); setSize(n); }}/></div>
    </>}
  </main>;
}
