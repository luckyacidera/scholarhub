import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { apiRequest, type PageResult } from "../../../lib/api/client";
import { scholarshipKeys } from "./scholarship-keys";
import type { DirectoryFilters, Scholarship } from "../types";
export const SCHOLARSHIP_PAGE_SIZE = 12;
export function uniqueScholarships(pages: readonly PageResult<Scholarship>[]): Scholarship[] {
  const unique = new Map<string, Scholarship>();
  for (const page of pages) for (const item of page.items) if (!unique.has(item.id)) unique.set(item.id, item);
  return [...unique.values()];
}
export function useScholarships(filters: DirectoryFilters & { trackedOnly?: boolean; stage?: string; prioritizeTracked?: boolean }) {
  const [search, setSearch] = useState(filters.search);
  useEffect(() => { const timer = setTimeout(() => setSearch(filters.search), 250); return () => clearTimeout(timer); }, [filters.search]);
  const query = useInfiniteQuery({
    queryKey: filters.trackedOnly ? ["tracked-scholarships", {search,stage:filters.stage}, "infinite"] : [...scholarshipKeys.list({ search, provider: filters.provider, deadline: filters.deadline, region: filters.region, course: filters.course, year: filters.year }), filters.prioritizeTracked ? "tracked-first" : "public", "infinite"],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => {
      const params = new URLSearchParams({ search, provider: filters.provider, page: String(pageParam), pageSize: String(SCHOLARSHIP_PAGE_SIZE) });
      if (filters.trackedOnly) params.set("stage", filters.stage ?? "all");
      else if (filters.deadline && filters.deadline !== "all") params.set("deadline", filters.deadline);
      if (!filters.trackedOnly) for (const key of ["region", "course", "year"] as const) if (filters[key] && filters[key] !== "all") params.set(key, filters[key]);
      return apiRequest<PageResult<Scholarship>>(`${filters.trackedOnly ? "/tracked/scholarships" : "/scholarships"}?${params}`, { signal });
    },
    getNextPageParam: (lastPage, _pages, pageNumber) => lastPage.items.length > 0 && pageNumber * lastPage.pageSize < lastPage.total ? pageNumber + 1 : undefined,
    staleTime: 60_000,
    retry: 1,
  });
  const data = useMemo(() => query.data ? uniqueScholarships(query.data.pages) : undefined, [query.data]);
  const loading = useRef(false);
  const { fetchNextPage, hasNextPage, isFetching } = query;
  const loadMore = useCallback(async () => {
    if (loading.current || !hasNextPage || isFetching) return;
    loading.current = true;
    try { await fetchNextPage({ cancelRefetch: false }); } finally { loading.current = false; }
  }, [fetchNextPage, hasNextPage, isFetching]);
  // A later-page failure must leave previously loaded cards visible.
  const status = query.isPending ? "pending" : query.isError && !query.data ? "error" : "success";
  return { ...query, status, data, loadMore, total: query.data?.pages[0]?.total ?? 0 };
}
