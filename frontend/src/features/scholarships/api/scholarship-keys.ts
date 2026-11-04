import type { DirectoryFilters } from "../types";

export const scholarshipKeys = {
  all: ["scholarships"] as const,
  list: (filters: DirectoryFilters) => [...scholarshipKeys.all, "list", filters] as const,
};
