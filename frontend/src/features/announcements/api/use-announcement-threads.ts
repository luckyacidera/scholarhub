import { useEffect, useState } from "react";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useAuth } from "../../../app/AuthProvider";
import { apiRequest, type PageResult } from "../../../lib/api/client";
import type { AnnouncementMessage, AnnouncementThread } from "../types";
export function useAnnouncementSearch(value: string) {
  const [search, setSearch] = useState(value);
  useEffect(() => { const timer = setTimeout(() => setSearch(value), 250); return () => clearTimeout(timer); }, [value]);
  return search;
}
export function useAnnouncementThreads(value: string) {
  const search = useAnnouncementSearch(value);
  const { user } = useAuth();
  return useInfiniteQuery({ queryKey: ["announcements", "channels", user?.id ?? "anonymous", search], initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => apiRequest<PageResult<AnnouncementThread>>(`/announcement-threads?${new URLSearchParams({search,page:String(pageParam),pageSize:"20"})}`, { signal }),
    getNextPageParam: (last, _pages, number) => last.items.length && number * last.pageSize < last.total ? number + 1 : undefined,
    staleTime: 15_000, refetchInterval: 30_000,
  });
}
export function useLinkedAnnouncementThread(id: string | null, enabled: boolean) {
  return useQuery({ queryKey: ["announcements", "channel", id],
    queryFn: ({ signal }) => apiRequest<AnnouncementThread>(`/announcement-threads/${encodeURIComponent(id!)}`, { signal }), enabled: enabled && Boolean(id), retry: false,
  });
}
export function useAnnouncementMessages(id: string, value: string) {
  const { user } = useAuth(); const search = useAnnouncementSearch(value);
  const account = user?.id ?? "anonymous";
  const queryKey = ["announcements", "thread", id, account, search] as const;
  const query = useInfiniteQuery({ queryKey, initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => apiRequest<PageResult<AnnouncementMessage>>(`/announcement-threads/${encodeURIComponent(id)}/messages?${new URLSearchParams({search,page:String(pageParam),pageSize:"20"})}`, { signal }),
    getNextPageParam: (last, _pages, number) => last.items.length && number * last.pageSize < last.total ? number + 1 : undefined,
    staleTime: 15_000, refetchInterval: 30_000,
  });
  return { ...query, search, account, queryKey };
}
