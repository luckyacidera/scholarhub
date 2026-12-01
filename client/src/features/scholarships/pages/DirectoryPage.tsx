/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- Preview panels are focusable so keyboard users can scroll their contents. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "../../../lib/api/client";
import type { Scholarship } from "../types";
import { BrowseSectionTabs } from "../../../components/BrowseSectionTabs";
import { useTrackedScholarships, trackingStageLabels } from "../../../app/TrackedScholarshipsProvider";
import { Search, X, LoaderCircle, ListFilter, Check } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import { useScholarships } from "../api/use-scholarships";
import { directorySearchSchema } from "../schemas";
import { ScholarshipDetail } from "../components/ScholarshipDetail";
import { ScholarshipRow } from "../components/ScholarshipRow";
import { compareScholarshipDeadlines } from "../../../lib/scholarship-order";
import { cn } from "../../../lib/utils";
import { useStudentEligibility } from "../../eligibility/api/use-eligibility-screening";
import { useMobileDrawer } from "../../../components/useMobileDrawer";
import { useMobileDrawerMotion } from "../../../components/useMobileDrawerMotion";
import { SearchFilterBar } from "../components/SearchFilterBar";
import { useAuth } from "../../../app/AuthProvider";
import { MarketingHeader } from "../../marketing/components/MarketingHeader";

type Props = { view?: "browse" | "tracked" };

export function DirectoryPage({ view = "browse" }: Props) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const publicView = view === "browse" && !user?.authenticated;
  const [searchParams, setSearchParams] = useSearchParams();
  const parsed = directorySearchSchema.safeParse(Object.fromEntries(searchParams));
  const filters = parsed.success ? parsed.data : directorySearchSchema.parse({});
  const { tracked, startTracking, stopTracking } = useTrackedScholarships();
  const trackingFilter = searchParams.get("stage") ?? "all";
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterClosing, setFilterClosing] = useState(false);
  const filterTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const detailRef = useRef<HTMLElement>(null);
  const resultsRef = useRef<HTMLElement>(null);
  const { data, status, refetch, hasNextPage, isFetching, isFetchingNextPage, isFetchNextPageError, loadMore, total } = useScholarships({ search: filters.search, provider: view === "browse" ? filters.provider : "all", deadline: view === "browse" ? filters.deadline : "all", region: filters.region, course: filters.course, year: filters.year, trackedOnly: view === "tracked", stage: trackingFilter, prioritizeTracked: view === "browse" && Boolean(user?.roles.includes("Student")) });
  const lastLoadScroll = useRef(0);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const linkedScholarship = useQuery({
    queryKey: ["scholarships", "detail", filters.selected],
    queryFn: ({ signal }) => apiRequest<Scholarship>(`/scholarships/${encodeURIComponent(filters.selected!)}`, { signal }),
    enabled: Boolean(filters.selected && data && !data.some(item => item.id === filters.selected)),
    staleTime: 60_000,
  });
  useEffect(() => {
    const panel = detailRef.current;
    if (!panel) return;
    const resize = () => panel.style.setProperty("--preview-top", `${Math.max(64, panel.getBoundingClientRect().top)}px`);
    resize();
    window.addEventListener("scroll", resize, { passive: true });
    window.addEventListener("resize", resize);
    const observer = new ResizeObserver(resize);
    observer.observe(document.getElementById("main-content")!);
    return () => { window.removeEventListener("scroll", resize); window.removeEventListener("resize", resize); observer.disconnect(); };
  }, []);
  const profile = useStudentEligibility(Boolean(user?.authenticated));
  const showAll = searchParams.get("matches") === "all";
  useEffect(() => { lastLoadScroll.current = 0; }, [filters.search, filters.deadline, filters.provider, filters.region, filters.course, filters.year, showAll, view, trackingFilter]);
  const assessments = new Map(profile.data?.screening?.items.map(item => [item.scholarshipId, item]) ?? []);
  const results = (data?.filter((item) => view === "tracked" ? Boolean(tracked[item.id]) && (trackingFilter === "all" || tracked[item.id]?.stage === trackingFilter) :
    showAll || !profile.data?.answers || assessments.get(item.id)?.status !== "possibleMismatch") ?? [])
    .sort((a, b) => view === "browse" && !publicView ? Number(Boolean(tracked[b.id])) - Number(Boolean(tracked[a.id])) || compareScholarshipDeadlines(a, b) : compareScholarshipDeadlines(a, b));
  const linked = linkedScholarship.data;
  const linkedVisible = linked && (view === "tracked" ? Boolean(tracked[linked.id]) && (trackingFilter === "all" || tracked[linked.id]?.stage === trackingFilter) : showAll || !profile.data?.answers || assessments.get(linked.id)?.status !== "possibleMismatch");
  const selected = results.find((item) => item.id === filters.selected) ?? (linkedVisible ? linked : undefined) ?? results[0];
  const mobileShowDetail = Boolean(filters.selected && selected);
  useLayoutEffect(() => {
    if (mobileShowDetail && detailRef.current) detailRef.current.scrollTop = 0;
  }, [mobileShowDetail, selected?.id]);
  const { closing: detailClosing, requestClose: closeDetail } = useMobileDrawerMotion(mobileShowDetail, backToResults);
  useMobileDrawer(filterOpen, closeFilter);
  useEffect(() => {
    if (!filterOpen) return;
    const onEscape = (event: KeyboardEvent) => { if (event.key === "Escape") closeFilter(); };
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [filterOpen]);
  useEffect(() => () => { if (filterTimer.current) clearTimeout(filterTimer.current); }, []);
  const isEmpty = status === "success" && results.length === 0 && !hasNextPage && !isFetching;
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || !hasNextPage || isFetching || isFetchNextPageError || mobileShowDetail && window.matchMedia("(max-width: 1023px)").matches) return;
    if (!("IntersectionObserver" in window)) return;
    const desktop = window.matchMedia("(min-width: 1024px)").matches;
    const scrollRoot = desktop ? resultsRef.current : null;
    const observer = new IntersectionObserver(entries => {
      const position = scrollRoot?.scrollTop ?? window.scrollY;
      if (entries.some(entry => entry.isIntersecting) && position > lastLoadScroll.current + 40) { lastLoadScroll.current = position; void loadMore(); }
    }, { root: scrollRoot, rootMargin: "100px 0px", threshold: 0 });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasNextPage, isFetching, isFetchNextPageError, loadMore, mobileShowDetail, data?.length]);
  const heading = view === "tracked" ? "Tracked scholarships" : "Browse scholarships";
  const description = view === "tracked"
    ? "Saved programs and personal progress notes. These are not provider application statuses."
    : "Explore scholarship programs and verify details with the provider.";

  function updateParam(key: "search" | "provider" | "selected" | "deadline" | "region" | "course" | "year", value: string | null) {
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      if (!value || (["provider", "deadline", "region", "course", "year"].includes(key) && value === "all")) next.delete(key);
      else next.set(key, value);
      if (key !== "selected") next.delete("selected");
      return next;
    }, { replace: key !== "selected" });
  }

  function selectItem(id: string) {
    updateParam("selected", id);
    detailRef.current?.scrollTo({ top: 0, behavior: "instant" });
  }

  function backToResults() {
    updateParam("selected", null);
  }

  function openFilter() {
    setFilterClosing(false);
    setFilterOpen(true);
  }

  function closeFilter() {
    if (filterTimer.current) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { setFilterOpen(false); return; }
    setFilterClosing(true);
    filterTimer.current = setTimeout(() => {
      filterTimer.current = null;
      setFilterOpen(false);
      setFilterClosing(false);
    }, 280);
  }

  function setTrackingFilter(stage: string) {
    setSearchParams(current => {
      const next = new URLSearchParams(current);
      if (stage === "all") next.delete("stage"); else next.set("stage", stage);
      next.delete("selected");
      return next;
    });
    closeFilter();
  }

  function setMismatchFilter(includeMismatches: boolean) {
    setSearchParams(current => {
      const next = new URLSearchParams(current);
      if (includeMismatches) next.set("matches", "all"); else next.delete("matches");
      next.delete("selected");
      return next;
    });
  }

  return (
    <div className={publicView ? "public-browse" : undefined}>
    {publicView && <MarketingHeader />}
    <main id="main-content" tabIndex={-1} className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pt-10">
      <div className="mb-8">
        <h1 className="min-h-8 text-2xl font-semibold leading-8 tracking-tight">{heading}</h1>
        <p className="mt-2 min-h-12 text-sm leading-6 text-muted sm:min-h-6">
          {description}
        </p>
        {view === "browse" && !publicView && <div className="mt-6"><BrowseSectionTabs /></div>}
        {view === "browse" && !publicView && !profile.data?.answers && <p className="mt-4 text-sm text-muted">{profile.isPending ? "Loading saved eligibility profile…" : profile.isError ? "Profile matching unavailable." : "Complete your student profile to see personalized matches."} <Link className="text-accent hover:underline" to="/eligibility">Set up profile</Link></p>}
      </div>
      {view === "browse" ? <SearchFilterBar
        search={filters.search}
        onSearchChange={value => updateParam("search", value)}
        showMismatches={showAll}
        onShowMismatchesChange={setMismatchFilter}
        deadline={filters.deadline}
        onDeadlineChange={value => updateParam("deadline", value)}
        publicView={publicView}
        provider={filters.provider}
        onProviderChange={value => updateParam("provider", value)}
        region={filters.region}
        onRegionChange={value => updateParam("region", value)}
        course={filters.course}
        onCourseChange={value => updateParam("course", value)}
        year={filters.year}
        onYearChange={value => updateParam("year", value)}
      /> : <div className="sticky top-14 z-30 mb-5 mt-6 flex items-end gap-3 bg-background py-3">
          <div className="min-w-0 flex-1">
            <Label htmlFor="directory-search" className="sr-only">Search scholarships</Label>
            <div className="relative">
              <Search size={16} strokeWidth={1.5} aria-hidden="true" className="pointer-events-none absolute left-3 top-3 text-muted sm:top-2.5" />
              <Input
                id="directory-search"
                className="h-10 pl-9 pr-9 sm:h-10"
                value={filters.search}
                onChange={(event) => updateParam("search", event.currentTarget.value)}
                placeholder="Program name, provider or keyword"
                autoComplete="off"
              />
              {filters.search && (
                <button type="button" className="absolute right-0 top-0 flex size-10 items-center justify-center rounded-md text-muted hover:text-foreground sm:size-9" onClick={() => updateParam("search", "")} aria-label="Clear search">
                  <X size={16} strokeWidth={1.5} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>
          <button type="button" aria-label={`Filter tracking status: ${trackingFilter === "all" ? "All" : trackingStageLabels[trackingFilter as keyof typeof trackingStageLabels]}`} aria-haspopup="dialog" aria-expanded={filterOpen} onClick={openFilter} className={cn("flex size-10 shrink-0 items-center justify-center rounded-md border border-border-strong bg-surface text-muted hover:border-accent hover:text-accent", trackingFilter !== "all" && "border-accent bg-accent-subtle text-accent")}><ListFilter size={18} strokeWidth={1.7}/></button>
      </div>}

      {view === "tracked" && filterOpen && <div className="fixed inset-0 z-[60]" role="presentation">
        <button type="button" aria-label="Close filters" className={cn("filter-sheet-backdrop absolute inset-0 w-full bg-black/40", filterClosing && "filter-sheet-backdrop--closing")} onClick={closeFilter}/>
        <section role="dialog" aria-modal="true" aria-labelledby="directory-filter-title" className={cn("filter-sheet absolute inset-x-0 bottom-0 mx-auto max-w-lg rounded-t-2xl border border-border bg-surface px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4 sm:bottom-5 sm:rounded-2xl", filterClosing && "filter-sheet--closing")}>
          <div className="mx-auto mb-5 h-1 w-10 rounded-full bg-border-strong sm:hidden"/>
          <div className="flex items-center justify-between gap-3"><h2 id="directory-filter-title" className="text-base font-semibold">Tracking status</h2><button type="button" aria-label="Close filters" className="flex size-9 items-center justify-center rounded-md text-muted hover:bg-surface-muted" onClick={closeFilter}><X size={18}/></button></div>
          <div className="mt-4 divide-y divide-border border-y border-border">{[["all", "All scholarships"], ...Object.entries(trackingStageLabels)].map(([value, label]) => <button key={value} type="button" aria-pressed={trackingFilter === value} onClick={() => setTrackingFilter(value ?? "all")} className="flex min-h-12 w-full items-center justify-between gap-4 px-1 text-left text-sm hover:text-accent"><span>{label}</span>{trackingFilter === value && <Check size={17} className="text-accent"/>}</button>)}</div>
        </section>
      </div>}

      <div className="grid grid-cols-1 items-start gap-6 lg:min-h-[calc(100dvh-5rem)] lg:grid-cols-5">
        <section
          ref={resultsRef}
          className="scholarship-results-scroll min-w-0 lg:col-span-2"
          aria-label="Scholarship search results"
        >
          <div className={cn("scholarship-results-heading sticky z-20 flex min-h-12 items-center justify-between gap-3 bg-background pb-3", view === "tracked" ? "top-[7.5rem] lg:top-0" : "top-0")}>
            <h2 className="text-sm font-medium">{view === "tracked" ? "Tracking list" : "Scholarships"}</h2>
            <span className="text-xs tabular-nums text-muted" aria-live="polite">
              {status === "success" ? `${results.length} ${results.length === 1 ? "result" : "results"}${hasNextPage ? " loaded" : ""}` : "Loading"}
            </span>
          </div>
          {status === "pending" && (
            <div aria-label="Loading scholarship results" className="divide-y divide-border">
              {[1, 2, 3, 4].map((number) => (
                <div key={number} className="space-y-3 px-5 py-6">
                  <div className="h-5 w-4/5 rounded-sm bg-surface-muted" />
                  <div className="h-3 w-1/2 rounded-sm bg-surface-muted" />
                  <div className="h-3 w-2/3 rounded-sm bg-surface-muted" />
                </div>
              ))}
            </div>
          )}
          {status === "error" && (
            <div className="px-5 py-8">
              <p className="text-sm">Scholarships could not be loaded.</p>
              <Button size="sm" variant="outline" className="mt-3" onClick={() => void refetch()}>Retry</Button>
            </div>
          )}
          {isEmpty && (
            <div className="px-5 py-8">
              <p className="text-sm text-muted">{view === "tracked" ? "No tracked scholarships match these filters." : "No scholarships match these filters."}</p>
              {view !== "browse" ? (
                <Button variant="outline" size="sm" className="mt-3" asChild><Link to="/scholarships">Browse scholarships</Link></Button>
              ) : (
                <Button size="sm" variant="outline" className="mt-3" onClick={() => setSearchParams(new URLSearchParams(), { replace: true })}>Clear filters</Button>
              )}
            </div>
          )}
          {status === "success" && results.length > 0 && (
            <ul className={cn("w-full", view === "tracked" ? "border-y border-border" : "grid gap-3")}>
              {results.map((item) => {
                return <ScholarshipRow
                  key={item.id}
                  scholarship={item}
                  selected={selected?.id === item.id}
                  tracked={Boolean(tracked[item.id])}
                  onSelect={() => selectItem(item.id)}
                  onToggleTracking={() => publicView ? navigate(`/login?returnTo=${encodeURIComponent(`/scholarships?selected=${item.id}`)}`) : tracked[item.id] ? stopTracking(item.id) : startTracking(item.id)}
                  trackingStage={view === "tracked" ? tracked[item.id]?.stage : undefined}
                  assessment={assessments.get(item.id)}
                  titleOnly={view === "tracked"}
                  publicView={publicView}
                />;
              })}
            </ul>
          )}
          {status === "success" && <div ref={sentinelRef} className="mt-5 flex min-h-16 flex-col items-center justify-center gap-3 py-4 text-center" aria-live="polite">
            {isFetchingNextPage ? <p role="status" className="inline-flex items-center gap-2 text-xs text-muted"><LoaderCircle size={16} className="animate-spin motion-reduce:animate-none" aria-hidden="true"/>Loading more scholarships…</p> : isFetchNextPageError ? <div><p role="alert" className="text-xs text-danger">More scholarships could not be loaded. Your current results are still available.</p><Button size="sm" variant="outline" className="mt-3" onClick={() => void loadMore()}>Retry loading</Button></div> : hasNextPage ? <Button size="sm" variant="outline" onClick={() => void loadMore()} disabled={isFetching}>Load more scholarships</Button> : !isEmpty ? <p className="text-xs text-muted">All matching scholarships loaded.</p> : null}
            {hasNextPage && <p className="text-xs text-muted">{results.length} shown · {total} programs in these search results</p>}
          </div>}
        </section>

        {mobileShowDetail && <button type="button" className={cn("mobile-drawer-backdrop", detailClosing && "mobile-drawer-backdrop--closing")} onClick={closeDetail} aria-label="Close scholarship details" />}
        <aside
          ref={detailRef}
          className={cn(
            "scholarship-preview-scroll min-w-0 rounded-lg border border-border bg-surface lg:col-span-3",
            mobileShowDetail && "mobile-detail-drawer",
            detailClosing && "mobile-detail-drawer--closing",
            !mobileShowDetail && "hidden lg:block",
          )}
          aria-label="Scholarship preview"
          tabIndex={0}
        >
          {selected ? (
            <ScholarshipDetail
              key={selected.id}
              scholarship={selected}
              onBack={closeDetail}
              showBack={mobileShowDetail}
              assessment={assessments.get(selected.id)}
              screeningDisclaimer={profile.data?.screening?.disclaimer}
              publicView={publicView}
            />
          ) : status === "pending" ? (
            <div className="px-6 py-8" aria-label="Loading details">
              <div className="h-6 w-4/5 rounded-sm bg-surface-muted" />
              <div className="mt-4 h-4 w-1/2 rounded-sm bg-surface-muted" />
              <div className="mt-8 h-24 rounded-sm bg-surface-muted" />
            </div>
          ) : (
            <div className="px-6 py-12">
              <h2 className="text-base font-medium">No scholarship selected</h2>
              <p className="mt-2 text-sm text-muted">Choose a program from the list to review its details.</p>
            </div>
          )}
        </aside>
      </div>
    </main>
    </div>
  );
}
