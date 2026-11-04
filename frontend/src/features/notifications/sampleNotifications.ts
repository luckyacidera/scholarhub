import type { Notice } from "../operations/api/use-operations";

// Local visual previews appear only in development when an account has no notices.
export const sampleNotifications: Notice[] = [
  {
    id: "preview-deadline",
    title: "Preview · Scholarship deadline approaching",
    body: "Tertiary Education Subsidy (TES) closes soon. Review your tracked scholarship and prepare the remaining documents.",
    relatedPath: "/app/tracked",
    createdAtUtc: new Date().toISOString(),
    readAtUtc: new Date().toISOString(),
  },
  {
    id: "preview-reply",
    title: "Preview · Scholarship office replied",
    body: "Your inquiry has a new response. Open Questions to read the thread and reply.",
    relatedPath: "/app/questions",
    createdAtUtc: new Date().toISOString(),
    readAtUtc: new Date().toISOString(),
  },
];
