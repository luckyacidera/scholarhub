import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "./ui/button";

type Props = { page: number; pageSize: number; total: number; onPage: (page: number) => void;
  onPageSize: (size: number) => void };

export function PaginationBar({ page, pageSize, total, onPage, onPageSize }: Props) {
  const lastPage = Math.max(1, Math.ceil(total / pageSize));
  return <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-4 text-xs text-muted">
    <p className="font-mono tabular-nums">{total === 0 ? "0" : (page - 1) * pageSize + 1}–{Math.min(total, page * pageSize)} of {total}</p>
    <div className="flex items-center gap-3">
      <label htmlFor="rows-per-page">Rows</label>
      <select id="rows-per-page" className="h-10 rounded-md border border-border bg-surface px-2 text-foreground"
        value={pageSize} onChange={event => onPageSize(Number(event.target.value))}>
        {[10, 20, 50].map(n => <option key={n} value={n}>{n}</option>)}
      </select>
      <span className="font-mono tabular-nums">{page} / {lastPage}</span>
      <Button type="button" variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><ChevronLeft size={16} /></Button>
      <Button type="button" variant="outline" size="sm" disabled={page >= lastPage} onClick={() => onPage(page + 1)} aria-label="Next page"><ChevronRight size={16} /></Button>
    </div>
  </div>;
}
