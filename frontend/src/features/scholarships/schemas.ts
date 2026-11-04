import { z } from "zod";

export const directorySearchSchema = z.object({
  search: z.string().trim().max(100).default(""),
  provider: z.enum(["all", "unifast", "dost", "ched", "owwa", "university", "foundation"]).default("all"),
  deadline: z.enum(["all", "week", "month", "later", "unconfirmed"]).default("all"),
  region: z.enum(["all", "ncr", "car", "i", "ii", "iii", "iv-a", "mimaropa", "v", "vi", "vii", "viii", "ix", "x", "xi", "xii", "xiii", "barmm"]).default("all"),
  course: z.enum(["all", "stem", "agriculture", "health", "education", "business", "arts"]).default("all"),
  year: z.enum(["all", "incoming", "1", "2", "3", "4", "graduate"]).default("all"),
  selected: z.string().max(100).optional(),
});

export const profileSchema = z.object({
  yearLevel: z.enum(["incoming", "1", "2", "3", "4"]),
  field: z.enum(["stem", "other"]),
  ofwDependent: z.enum(["yes", "no"]),
});

export type ProfileValues = z.infer<typeof profileSchema>;
