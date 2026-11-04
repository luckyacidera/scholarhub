import type { AnnouncementFilters } from "../types";

export const announcementKeys = {
  all: ["announcements"] as const,
  list: (filters: AnnouncementFilters) => [...announcementKeys.all, "list", filters] as const,
};
