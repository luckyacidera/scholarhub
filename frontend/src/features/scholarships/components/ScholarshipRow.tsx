import { Bookmark, ChevronRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "../../../lib/api/client";
import { deadlineCopy, deadlineState } from "../../../lib/deadline";
import { formatDate } from "../../../lib/date";
import { eligibilityKey, requirementKey } from "./checklist-keys";
import { trackingStageLabels, type TrackingStage } from "../../../app/tracking-store";
import { cn } from "../../../lib/utils";
import type { Scholarship } from "../types";
import type { ScreeningItem } from "../../eligibility/api/use-eligibility-screening";

type Props = {
  scholarship: Scholarship;
  selected: boolean;
  tracked: boolean;
  onSelect: () => void;
  onToggleTracking: () => void;
  trackingStage?: TrackingStage;
  assessment?: ScreeningItem;
  titleOnly?: boolean;
  publicView?: boolean;
};

export function ScholarshipRow({ scholarship, selected, tracked, onSelect, onToggleTracking, trackingStage, assessment, titleOnly = false, publicView = false }: Props) {
  const { data: progress } = useQuery({
    queryKey: ["requirements", scholarship.id],
    staleTime: 30_000,
    enabled: tracked && !publicView,
    queryFn: () => apiRequest<Record<string, boolean>>(`/requirements/${encodeURIComponent(scholarship.id)}`),
  });
  const groups = [
    { label: "Eligibility", items: scholarship.eligibilityToConfirm, keyFor: eligibilityKey },
    { label: "Documents", items: scholarship.sampleDocuments, keyFor: requirementKey },
  ];
  const trackingLabel = trackingStage ? trackingStageLabels[trackingStage] : undefined;
  if (titleOnly) return <li className="border-b border-border last:border-b-0">
    <button type="button" onClick={onSelect} aria-current={selected ? "true" : undefined} className={cn("w-full px-3 py-4 text-left hover:bg-surface-muted", selected && "bg-accent-subtle")}>
      <span className="flex items-start justify-between gap-3"><span className="min-w-0 break-words text-sm font-semibold leading-5">{scholarship.name}</span><ChevronRight size={17} className="mt-0.5 shrink-0 text-muted" aria-hidden="true"/></span>
      <span className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-muted">
        {trackingLabel && <span className="inline-flex items-center gap-1.5"><span aria-hidden="true" className={`tracking-stage-dot tracking-stage-dot--${trackingStage}`}/>{trackingLabel}</span>}
        <span>{scholarship.deadlineAt ? formatDate(scholarship.deadlineAt) : "Deadline not confirmed"}</span>
        {deadlineState(scholarship.deadlineAt) !== "unknown" && <span className={`deadline-${deadlineState(scholarship.deadlineAt)}`}>{deadlineCopy(scholarship.deadlineAt)}</span>}
      </span>
      <span className="mt-3 grid grid-cols-2 gap-3">{groups.map(group => { const count = group.items.filter(item => progress?.[group.keyFor(item)]).length; return <span key={group.label} className="min-w-0"><span className="mb-1 flex justify-between gap-2 text-xs text-muted"><span>{group.label}</span><span className="tabular-nums">{count}/{group.items.length}</span></span><progress aria-label={`${group.label} checklist progress for ${scholarship.name}`} className="checklist-progress block h-1 w-full" value={count} max={group.items.length || 1}/></span>; })}</span>
    </button>
  </li>;
  return (
    <li className={cn("relative h-full rounded-2xl border border-border-strong bg-surface transition-colors hover:border-accent", selected && "border-accent")}>
      <div className="flex h-full flex-col p-4">
        <div className="flex items-start gap-2">
          <button type="button" onClick={onSelect} aria-current={selected ? "true" : undefined} aria-label={`Preview ${scholarship.name}`}
            className="min-w-0 flex-1 text-left after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-accent">
            <span className="mb-2 flex flex-wrap items-center gap-2"><span className="inline-flex rounded-md bg-accent-subtle px-2 py-1 text-xs font-medium leading-4 text-accent">{scholarship.type}</span>{deadlineState(scholarship.deadlineAt) !== "unknown" && <span className={`deadline-pill text-xs deadline-${deadlineState(scholarship.deadlineAt)}`}>{deadlineCopy(scholarship.deadlineAt)}</span>}</span>
            <span className="block break-words text-sm font-semibold leading-5">{scholarship.name}</span>
          </button>
          <button type="button" onClick={onToggleTracking} aria-pressed={tracked} aria-label={publicView ? `Sign in to track ${scholarship.name}` : tracked ? `Stop tracking ${scholarship.name}` : `Track ${scholarship.name}`}
            className={cn("relative z-10 -mr-2 -mt-2 flex size-10 shrink-0 items-center justify-center rounded-md text-muted hover:text-accent", tracked && "text-accent")}>
            <Bookmark size={19} fill={tracked ? "currentColor" : "none"} aria-hidden="true" />
          </button>
        </div>
        {!publicView && <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
          {trackingLabel && <span className="rounded-md bg-accent-subtle px-2 py-0.5 text-accent">{trackingLabel}</span>}
          <span className={assessment?.status === "possibleMatch" ? "text-success" : assessment?.status === "possibleMismatch" ? "text-danger" : ""}>
            {assessment?.status === "possibleMatch" ? "Potentially qualified" : assessment?.status === "possibleMismatch" ? "Profile mismatch" : null}
          </span>
        </div>}
        {!publicView && <div className="mt-auto grid grid-cols-2 gap-4 pt-4">
          {groups.map(group => {
            const count = group.items.filter(item => progress?.[group.keyFor(item)]).length;
            return <div key={group.label}>
              <div className="mb-1.5 flex justify-between gap-2 text-xs text-muted"><span>{group.label}</span><span className="tabular-nums">{count}/{group.items.length}</span></div>
              <progress aria-label={`${group.label} checklist progress for ${scholarship.name}`} className="checklist-progress block h-1 w-full" value={count} max={group.items.length || 1} />
            </div>;
          })}
        </div>}
      </div>
    </li>
  );
}
