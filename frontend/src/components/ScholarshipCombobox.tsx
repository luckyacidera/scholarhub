import { useEffect, useId, useRef, useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { apiRequest, type PageResult } from "../lib/api/client";

type Option = { id: string; name: string };
export function ScholarshipCombobox({ id, value, onChange, disabled = false, invalid = false }: {
  id: string; value: string; onChange: (id: string) => void; disabled?: boolean; invalid?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [chosen, setChosen] = useState<Option | null>(null);
  const [active, setActive] = useState(0);
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => { const timer = setTimeout(() => { setDebounced(search); setActive(0); }, 250); return () => clearTimeout(timer); }, [search]);
  const query = useInfiniteQuery({ queryKey: ["student", "question-scholarships", debounced], initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => apiRequest<PageResult<Option>>(`/scholarships?search=${encodeURIComponent(debounced)}&page=${pageParam}&pageSize=12`, { signal }),
    getNextPageParam: page => page.items.length && page.page * page.pageSize < page.total ? page.page + 1 : undefined, staleTime: 60_000 });
  const items = [...new Map(query.data?.pages.flatMap(page => page.items).map(item => [item.id, item]) ?? []).values()];
  const linked = useQuery({ queryKey: ["scholarships", "detail", value], enabled: Boolean(value && query.data && !items.some(item => item.id === value) && chosen?.id !== value),
    queryFn: ({ signal }) => apiRequest<Option>(`/scholarships/${encodeURIComponent(value)}`, { signal }), staleTime: 60_000 });
  const selected = items.find(item => item.id === value) ?? (chosen?.id === value ? chosen : linked.data);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) { if (!root.current?.contains(event.target as Node)) { setOpen(false); setSearch(""); } }
    document.addEventListener("pointerdown", outside); return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  useEffect(() => { if (open) document.getElementById(`${listId}-${active}`)?.scrollIntoView?.({ block: "nearest" }); }, [active, listId, open]);
  function choose(item: Option) { setChosen(item); onChange(item.id); setOpen(false); setSearch(""); }
  return <div ref={root} className="relative mt-2 min-w-0">
    <input id={id} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={listId} aria-invalid={invalid}
      aria-activedescendant={open && items[active] ? `${listId}-${active}` : undefined} autoComplete="off" disabled={disabled}
      title={selected?.name} placeholder="Search or choose a scholarship" value={open ? search : selected?.name ?? ""}
      className="h-10 w-full min-w-0 truncate rounded-md border border-border-strong bg-surface px-3 font-sans text-xs text-foreground focus-visible:outline-2 focus-visible:outline-accent"
      onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onChange={event => { setSearch(event.target.value); setOpen(true); }}
      onBlur={event => { if (!event.currentTarget.parentElement?.contains(event.relatedTarget as Node)) { setOpen(false); setSearch(""); } }}
      onKeyDown={event => {
        if (event.key === "Escape" && open) { event.preventDefault(); event.stopPropagation(); setOpen(false); setSearch(""); }
        if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); setOpen(true); setActive(index => Math.max(0, Math.min(items.length - 1, index + (event.key === "ArrowDown" ? 1 : -1)))); }
        if (event.key === "Enter" && open) { event.preventDefault(); if (items[active]) choose(items[active]); }
      }}/>
    {open && <div className="absolute inset-x-0 top-full z-30 mt-1 max-h-60 overflow-x-hidden overflow-y-auto rounded-md border border-border-strong bg-surface shadow-lg">
      <div role="listbox" id={listId} aria-label="Scholarships">{items.map((item,index) => <button type="button" tabIndex={-1} key={item.id} role="option" id={`${listId}-${index}`} aria-selected={value === item.id} title={item.name}
        onPointerDown={event => event.preventDefault()} onClick={() => choose(item)} onMouseEnter={() => setActive(index)}
        className={`block w-full cursor-pointer truncate px-3 py-2.5 font-sans text-left text-xs leading-5 ${index === active ? "bg-accent-subtle text-accent" : "text-foreground"}`}>{item.name}</button>)}</div>
      {query.isPending && <p role="status" className="px-3 py-3 text-xs text-muted">Loading scholarships…</p>}
      {query.isError && <p role="alert" className="px-3 py-3 text-xs">Could not load scholarships. <button type="button" className="text-accent" onClick={() => void query.refetch()}>Retry</button></p>}
      {!query.isPending && !query.isError && !items.length && <p className="px-3 py-3 text-xs text-muted">No matching scholarships.</p>}
      {query.hasNextPage && <button type="button" onPointerDown={event => event.preventDefault()} disabled={query.isFetchingNextPage} onClick={() => void query.fetchNextPage({ cancelRefetch: false })} className="w-full px-3 py-3 text-left text-xs text-accent">{query.isFetchingNextPage ? "Loading…" : "Load more scholarships"}</button>}
    </div>}
  </div>;
}
