import { ExternalLink } from "lucide-react";
import type { ScreeningItem } from "../api/use-eligibility-screening";
import { screeningStatusCopy } from "../screening-copy";
type ResultRowProps = { item: ScreeningItem };
export function ResultRow({ item }: ResultRowProps) {
  const { label: statusLabel, color } = screeningStatusCopy[item.status];
  return <article className="border-b border-border py-6 last:border-b-0">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div><h3 className="font-heading text-base font-semibold">{item.name}</h3><p className="mt-1 text-sm text-muted">{item.provider}</p></div>
      <p className={`text-xs font-medium ${color}`}>{statusLabel}</p>
    </div>
    <ul className="mt-4 list-disc space-y-1 pl-5 text-sm leading-6 text-muted">
      {item.reasons.map((reason, index) => <li key={`${item.scholarshipId}-${index}`}>{reason}</li>)}
    </ul>
    <p className="mt-3 font-mono text-xs text-muted">Criteria: {item.criteriaSource}</p>
    <a className="mt-3 inline-flex min-h-10 items-center gap-2 text-sm font-medium text-accent underline-offset-4 hover:underline" href={item.officialUrl} target="_blank" rel="noopener noreferrer">Official source <ExternalLink size={16} strokeWidth={1.5} /></a>
  </article>;
}

