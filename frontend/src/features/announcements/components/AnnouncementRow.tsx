import { cn } from "../../../lib/utils";
import type { Announcement } from "../types";

type Props = {
  announcement: Announcement;
  selected: boolean;
  onSelect: () => void;
};

const categoryLabel = {
  intake: "Intake / dates",
  requirements: "Requirements",
  advisory: "Advisory",
} as const;

export function AnnouncementRow({ announcement, selected, onSelect }: Props) {
  return (
    <li className={cn("border-b border-border last:border-b-0 transition-colors duration-150 hover:bg-surface-muted", selected && "bg-accent-subtle hover:bg-accent-subtle")}>
      <button type="button" onClick={onSelect} aria-current={selected ? "true" : undefined}
        className="w-full px-5 py-5 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent">
        <span className="font-mono text-xs text-muted">{categoryLabel[announcement.category]} · {announcement.isSample ? "Sample" : "Official notice"}</span>
        <span className="mt-2 block text-sm font-medium leading-6 text-foreground">{announcement.title}</span>
        <span className="mt-1 block text-xs text-muted">{announcement.provider}</span>
        <span className="mt-3 block text-xs leading-5 text-muted">{announcement.summary}</span>
        <span className="mt-3 block text-xs text-muted">{announcement.isSample ? "Not published · Not verified" : announcement.verifiedAt ? "Verified by OSAS" : "Unverified"}</span>
      </button>
    </li>
  );
}
