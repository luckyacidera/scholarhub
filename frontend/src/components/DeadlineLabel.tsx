import { formatDate } from "../lib/date";
import { deadlineCopy, deadlineState } from "../lib/deadline";

type Props = { date: string | null; compact?: boolean; emphasis?: boolean };

export function DeadlineLabel({ date, compact = false, emphasis = true }: Props) {
  const status = deadlineState(date);
  const tone = status === "open" ? "text-success" : status === "soon" ? "text-warning" :
    status === "urgent" || status === "closed" ? "text-danger" : "text-muted";
  return <span className="inline-flex flex-wrap items-center gap-y-1 font-sans">
    {date && status !== "unknown" && <>
      <span className={emphasis ? "text-muted tabular-nums" : "text-foreground font-normal normal-nums"}>{formatDate(date)}</span>
      <span className="mx-2 text-muted" aria-hidden="true">·</span>
    </>}
    <span className={`${tone} ${emphasis ? "font-medium tabular-nums" : "font-normal normal-nums"}`}>{deadlineCopy(date)}</span>
    {!compact && status === "closed" && <span className="ml-2 text-muted">Confirm with the official provider</span>}
  </span>;
}
