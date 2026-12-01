import { z } from "zod";

export const announcementSearchSchema = z.object({
  search: z.string().max(120).catch(""),
  category: z.enum(["all", "intake", "requirements", "advisory"]).catch("all"),
  selected: z.string().max(120).optional().catch(undefined),
});
