export type ProviderKey = "unifast" | "dost" | "ched" | "owwa" | "university" | "foundation";
export type AudienceSignal = "general" | "incoming" | "stem" | "ofw";

export type Scholarship = {
  id: string;
  name: string;
  provider: string;
  providerKey: ProviderKey;
  type: string;
  audience: AudienceSignal;
  description: string;
  officialUrl: string;
  sourceDomain: string;
  deadlineAt: string | null;
  verifiedAt: string | null;
  lastUpdatedAt: string | null;
  eligibilityToConfirm: string[];
  sampleDocuments: string[];
  isSample?: boolean;
  status?: string;
  benefitAmount?: string | null;
  benefitDuration?: string | null;
  returnService?: string | null;
  applicationSteps?: string[] | null;
  programCode?: string | null;
  applicationsOpenAt?: string | null;
  deadlineNote?: string | null;
  sourceCheckedAt?: string | null;
  region?: string;
  publishedAt?: string | null;
  coordinatorId?: string | null;
};

export type DirectoryFilters = {
  search: string;
  provider: ProviderKey | "all";
  deadline?: "all" | "week" | "month" | "later" | "unconfirmed";
  region?: string;
  course?: string;
  year?: string;
};
