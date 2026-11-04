import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import type { StudentQuestion } from "../../operations/api/use-operations";
import { inquiryReference } from "./InquiryTable";

export function MobileInquiryList({ items }: { items: StudentQuestion[] }) {
  return <div className="-mx-4 border-y border-border sm:hidden" aria-label="Scholarship inquiries">
    {items.length === 0 && <p className="px-4 py-8 text-center text-sm text-muted">No inquiries in this status.</p>}
    {items.map(item => {
      const answered = item.status === "Answered";
      return <Link key={item.id} to={`/app/questions/${item.id}`} aria-label={`Open inquiry ${inquiryReference(item.id)}`} className="flex min-h-18 items-start gap-3 border-b border-border px-4 py-4 last:border-b-0 active:bg-surface-muted">
        <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${answered ? "bg-emerald-500" : "bg-amber-400"}`}/>
        <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold leading-5">{item.scholarshipName || "Scholarship inquiry"}</span>
          <span className="mt-1 block truncate text-xs text-muted"><span className="font-mono">{inquiryReference(item.id)}</span> · <time dateTime={item.createdAtUtc}>{new Date(item.createdAtUtc).toLocaleDateString("en-PH", { month: "short", day: "numeric" })}</time> · {answered ? "Answered" : "Pending"}</span>
        </span>
        <ChevronRight size={17} className="mt-1 shrink-0 text-muted" aria-hidden="true"/>
      </Link>;
    })}
  </div>;
}
