export type AnnouncementCategory = "intake" | "requirements" | "advisory";

/** Published announcement data from the API. */
export type Announcement = {
  id: string;
  scholarshipId: string | null;
  title: string;
  provider: string;
  category: AnnouncementCategory;
  summary: string;
  context: string;
  toConfirm: readonly string[];
  suggestedActions: readonly string[];
  officialUrl: string;
  sourceDomain: string;
  publishedAt: string | null;
  verifiedAt: string | null;
  isSample?: boolean;
};

export type AnnouncementFilters = { search: string; category: AnnouncementCategory | "all" };

export type AnnouncementThread = {
  id: string; name: string; applicationsOpenAt: string | null; deadlineAt: string | null;
  announcementCount: number; latestTitle: string | null; latestPublishedAt: string | null;
  isTracked?: boolean;
};
export type AnnouncementMessage = {
  id: string; title: string; provider: string; body: string; officialUrl: string;
  publishedAt: string; likeCount: number; likedByMe: boolean;
};
