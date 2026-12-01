import { useCallback, useEffect, useRef, useState } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { Input } from "../../../components/ui/input";
import { Button } from "../../../components/ui/button";
import { cn } from "../../../lib/utils";
import type { DirectoryFilters, ProviderKey } from "../types";

export type SearchFilterBarProps = {
  search: string;
  onSearchChange: (value: string) => void;
  showMismatches: boolean;
  onShowMismatchesChange: (value: boolean) => void;
  deadline: "all" | "week" | "month" | "later" | "unconfirmed";
  onDeadlineChange: (value: SearchFilterBarProps["deadline"]) => void;
  publicView?: boolean;
  provider: ProviderKey | "all";
  onProviderChange: (value: ProviderKey | "all") => void;
  region: string;
  onRegionChange: (value: string) => void;
  course: string;
  onCourseChange: (value: string) => void;
  year: string;
  onYearChange: (value: string) => void;
};

const deadlineOptions: { value: SearchFilterBarProps["deadline"]; label: string }[] = [
  { value: "all", label: "Any deadline" },
  { value: "week", label: "Next 7 days" },
  { value: "month", label: "Next 30 days" },
  { value: "later", label: "More than 30 days" },
  { value: "unconfirmed", label: "Date unconfirmed" },
];
const providerOptions = [ ["all", "All providers"], ["ched", "CHED"], ["unifast", "UniFAST"], ["dost", "DOST-SEI"], ["owwa", "OWWA"], ["university", "Universities"], ["foundation", "Foundations"] ] as const;
const regionOptions = [ ["all", "Any region"], ["ncr", "NCR"], ["car", "CAR"], ["i", "Region I"], ["ii", "Region II"], ["iii", "Region III"], ["iv-a", "Region IV-A"], ["mimaropa", "MIMAROPA"], ["v", "Region V"], ["vi", "Region VI"], ["vii", "Region VII"], ["viii", "Region VIII"], ["ix", "Region IX"], ["x", "Region X"], ["xi", "Region XI"], ["xii", "Region XII"], ["xiii", "Caraga"], ["barmm", "BARMM"] ] as const;
const courseOptions = [ ["all", "Any course"], ["stem", "Science and technology"], ["agriculture", "Agriculture and fisheries"], ["health", "Health and medicine"], ["education", "Education"], ["business", "Business and finance"], ["arts", "Arts and humanities"] ] as const;
const yearOptions = [ ["all", "Any college year"], ["incoming", "Incoming college"], ["1", "First year"], ["2", "Second year"], ["3", "Third year"], ["4", "Fourth year"], ["graduate", "Graduate study"] ] as const;
function FilterSelect({ label, value, options, onChange }: { label: string; value: string; options: readonly (readonly [string, string])[]; onChange: (value: string) => void }) {
  return <label className="block text-xs font-medium text-muted">{label}<select aria-label={label} value={value} onChange={event => onChange(event.currentTarget.value)} className="mt-2 h-11 w-full rounded-md border border-border-strong bg-surface px-3 text-sm text-foreground focus:border-accent focus:outline-none">{options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}</select></label>;
}

export function SearchFilterBar({ search, onSearchChange, showMismatches, onShowMismatchesChange, deadline, onDeadlineChange, publicView = false, provider, onProviderChange, region, onRegionChange, course, onCourseChange, year, onYearChange }: SearchFilterBarProps) {
  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panel = useRef<HTMLElement>(null);
  const close = useCallback(() => {
    if (timer.current) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setOpen(false); return; }
    setClosing(true);
    timer.current = setTimeout(() => { timer.current = null; setOpen(false); setClosing(false); }, 280);
  }, []);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.querySelector<HTMLElement>("button")?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); close(); }
      if (event.key !== "Tab" || !panel.current) return;
      const controls = [...panel.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), select:not([disabled])')];
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", onKeyDown); };
  }, [open, close]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return <>
    <div className={`scholarship-search-bar sticky ${publicView ? "top-[4.5rem]" : "top-14"} z-30 -mx-4 mb-5 border-b px-4 py-2 sm:-mx-6 sm:mb-6 sm:px-6`}>
      <div className="flex items-center gap-2 sm:gap-3">
        <div className="relative min-w-0 flex-1">
          <Search size={16} strokeWidth={1.6} className="pointer-events-none absolute left-3 top-3 text-muted" aria-hidden="true"/>
          <Input aria-label="Search scholarships" value={search} onChange={event => onSearchChange(event.currentTarget.value)} placeholder="Search scholarships" autoComplete="off" className="h-10 pl-9 pr-9 sm:h-10"/>
          {search && <button type="button" aria-label="Clear search" onClick={() => onSearchChange("")} className="absolute right-0 top-0 flex size-10 items-center justify-center text-muted hover:text-foreground"><X size={16}/></button>}
        </div>
        <button type="button" aria-label="Filters" aria-expanded={open} aria-haspopup="dialog" onClick={() => { setClosing(false); setOpen(true); }} className="relative flex size-10 shrink-0 items-center justify-center rounded-md border border-border-strong bg-surface text-muted hover:text-foreground">
          <SlidersHorizontal size={18} strokeWidth={1.7} aria-hidden="true"/>
          {(showMismatches || deadline !== "all" || provider !== "all" || region !== "all" || course !== "all" || year !== "all") && <span className="absolute right-1 top-1 size-2 rounded-full bg-emerald-500" aria-hidden="true"/>}
        </button>
      </div>
    </div>
    {open && <div className="fixed inset-0 z-[60]">
      <button type="button" aria-label="Close filters" className={cn("filter-sheet-backdrop absolute inset-0 w-full bg-black/40", closing && "filter-sheet-backdrop--closing")} onClick={close}/>
      <section ref={panel} role="dialog" aria-modal="true" aria-labelledby="browse-filter-title" className={cn("filter-sheet absolute inset-x-0 bottom-0 mx-auto max-h-[85dvh] max-w-lg overflow-y-auto rounded-t-2xl border border-border bg-surface px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] pt-3 text-foreground sm:bottom-5 sm:rounded-2xl", closing && "filter-sheet--closing")}>
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-border-strong" aria-hidden="true"/>
        <div className="flex items-center justify-between"><h2 id="browse-filter-title" className="text-base font-semibold">Filters</h2><button type="button" aria-label="Close filters" className="flex size-10 items-center justify-center text-muted" onClick={close}><X size={18}/></button></div>
        {!publicView && <label className="mt-3 flex min-h-11 cursor-pointer items-center gap-3 border-y border-border py-3 text-sm">
          <input type="checkbox" checked={showMismatches} onChange={event => onShowMismatchesChange(event.currentTarget.checked)} className="size-4 accent-accent"/>
          Show programs with profile mismatches
        </label>}
        <fieldset className="mt-4"><legend className="mb-2 text-xs font-semibold text-muted">Deadline</legend><div className="divide-y divide-border border-y border-border">{deadlineOptions.map(option => <label key={option.value} className="flex min-h-11 cursor-pointer items-center gap-3 py-2 text-sm"><input type="radio" name="browse-deadline" value={option.value} checked={deadline === option.value} onChange={() => onDeadlineChange(option.value)} className="size-4 accent-accent"/>{option.label}</label>)}</div></fieldset>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <FilterSelect label="Region of study" value={region} options={regionOptions} onChange={onRegionChange}/>
          <FilterSelect label="Course" value={course} options={courseOptions} onChange={onCourseChange}/>
          <FilterSelect label="Provider" value={provider} options={providerOptions} onChange={value => onProviderChange(value as DirectoryFilters["provider"])}/>
          <FilterSelect label="College year" value={year} options={yearOptions} onChange={onYearChange}/>
        </div>
        <p className="mt-4 text-xs leading-5 text-muted">These filters narrow listings by their published focus. Confirm location, course, and year requirements with the provider.</p>
        <Button type="button" onClick={close} className="mt-4 h-11 w-full">Done</Button>
      </section>
    </div>}
  </>;
}
