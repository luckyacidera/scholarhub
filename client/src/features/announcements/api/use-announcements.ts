import { useQuery } from "@tanstack/react-query";
import { apiRequest, type PageResult } from "../../../lib/api/client";
import { announcementKeys } from "./announcement-keys";
import type { Announcement, AnnouncementFilters } from "../types";

export function useAnnouncements(filters: AnnouncementFilters) {
  const params = new URLSearchParams({ search: filters.search, category: filters.category, pageSize: "50" });
  return useQuery({ queryKey: announcementKeys.list(filters),
    queryFn: async () => (await apiRequest<PageResult<Announcement>>(`/announcements?${params}`)).items,
    staleTime: 30_000 });
}
