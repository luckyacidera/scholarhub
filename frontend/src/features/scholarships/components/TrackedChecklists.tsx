import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../../../lib/api/client";
import { eligibilityKey, requirementKey } from "./checklist-keys";
import type { ScreeningItem } from "../../eligibility/api/use-eligibility-screening";
import { screeningStatusCopy } from "../../eligibility/screening-copy";
import { Link } from "react-router-dom";

type Props = { scholarshipId: string; eligibility: string[]; requirements: string[]; assessment?: ScreeningItem; screeningDisclaimer?: string };
type Progress = Record<string, boolean>;
export function TrackedChecklists({ scholarshipId, eligibility, requirements, assessment, screeningDisclaimer }: Props) {
  const cache = useQueryClient();
  const queryKey = ["requirements", scholarshipId] as const;
  const confirmed = useRef<Progress>(cache.getQueryData<Progress>(queryKey) ?? {});
  const pending = useRef<Progress>({}); const active = useRef<Progress>({}); const failed = useRef<Progress>({});
  const inFlight = useRef(false); const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [saving, setSaving] = useState(false); const [saveError, setSaveError] = useState("");
  const { data, isPending, isError, refetch } = useQuery({ queryKey, staleTime: 30_000,
    queryFn: async () => {
      const values = await apiRequest<Progress>(`/requirements/${encodeURIComponent(scholarshipId)}`);
      confirmed.current = values;
      return { ...values, ...active.current, ...pending.current };
    },
  });
  const flush = useCallback(async function saveBatch() {
    if (inFlight.current || !Object.keys(pending.current).length) return;
    const items = pending.current; pending.current = {}; active.current = items; inFlight.current = true; setSaving(true);
    try {
      await apiRequest<void>(`/requirements/${encodeURIComponent(scholarshipId)}`, { method: "PATCH", body: JSON.stringify({ items }) });
      Object.assign(confirmed.current, items);
      for (const key of Object.keys(items)) delete failed.current[key];
      if (!Object.keys(failed.current).length) setSaveError("");
      void cache.invalidateQueries({ queryKey: ["account", "tracked"] });
    } catch {
      Object.assign(failed.current, items);
      cache.setQueryData<Progress>(["requirements", scholarshipId], current => {
        const next = { ...current };
        for (const key of Object.keys(items)) if (!(key in pending.current)) next[key] = confirmed.current[key] ?? false;
        return next;
      });
      setSaveError("Some changes could not be saved. Your other checks are still available.");
    } finally {
      active.current = {}; inFlight.current = false; setSaving(false);
      if (Object.keys(pending.current).length) void saveBatch();
    }
  }, [cache, scholarshipId]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); void flush(); }, [flush]);
  function change(item: string, completed: boolean) {
    pending.current[item] = completed; delete failed.current[item]; setSaveError("");
    cache.setQueryData<Progress>(queryKey, current => ({ ...current, [item]: completed }));
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void flush(), 150);
  }
  function retry() {
    const items = { ...failed.current, ...pending.current }; pending.current = items; failed.current = {}; setSaveError("");
    cache.setQueryData<Progress>(queryKey, current => ({ ...current, ...items })); void flush();
  }
  const groups = [
    { title: "Eligibility checklist", description: "Check the criteria you have reviewed. The provider confirms final eligibility.", items: eligibility, keyFor: eligibilityKey },
    { title: "Documents to prepare", description: "Check each document as you prepare it. Changes save automatically.", items: requirements, keyFor: requirementKey },
  ];
  return <div aria-label="Tracked scholarship checklists">
    {groups.map(group => <section key={group.title} className="border-t border-border py-6" aria-label={group.title}>
      <div className="flex items-baseline justify-between gap-4"><h3 className="text-base font-semibold">{group.title}</h3><span className="shrink-0 font-mono text-xs tabular-nums text-muted">{group.items.filter(item => data?.[group.keyFor(item)]).length} / {group.items.length}</span></div>
      {group.title === "Eligibility checklist" && (assessment ? <div className="mt-3 text-sm">
        <p className={`font-medium ${screeningStatusCopy[assessment.status].color}`}>{screeningStatusCopy[assessment.status].label}</p>
        {assessment.reasons.length > 0 && <ul className="mt-2 list-disc space-y-1 pl-5 leading-6 text-muted">{assessment.reasons.map((reason, index) => <li key={`${index}-${reason}`}>{reason}</li>)}</ul>}
        <p className="mt-2 font-mono text-xs text-muted">Criteria: {assessment.criteriaSource}</p>
        {assessment.checks?.length > 0 && <details className="mt-3 text-xs text-muted"><summary className="min-h-10 cursor-pointer py-2">How this match was assessed</summary><ul className="mt-2 divide-y divide-border border-y border-border">{assessment.checks.map((check, index) => <li key={`${index}-${check.criterion}`} className="py-2"><span className="font-medium text-foreground">{check.criterion}</span><span className="ml-2">{check.status === "met" ? "Met" : check.status === "unmet" ? "Not met" : check.status === "unknown" ? "Missing answer" : "Self-check"}</span><p className="mt-1">{check.explanation}</p></li>)}</ul></details>}
        <p className="mt-2 text-xs leading-5 text-muted">{screeningDisclaimer ?? "Preliminary screening only. The provider decides final eligibility."}</p>
      </div> : <p className="mt-3 text-sm leading-6 text-muted">Save your <Link to="/eligibility" className="font-medium text-accent hover:underline">profile</Link> to see a preliminary match.</p>)}
      <p className="mt-2 text-sm leading-6 text-muted">{group.description}</p>
      {isPending && <div aria-label="Loading checklist" className="mt-4 h-24 bg-surface-muted"/>}
      {isError && <p role="alert" className="mt-4 text-sm text-danger">Could not load your checklist. <button className="text-accent underline" onClick={() => void refetch()}>Retry</button></p>}
      {!isPending && !isError && <ul className="mt-4 divide-y divide-border border-y border-border">{group.items.map(item => {
        const key = group.keyFor(item); const checked = Boolean(data?.[key]);
        return <li key={key}><label className="flex min-h-12 cursor-pointer items-start gap-3 py-3 text-sm">
          <input type="checkbox" className="mt-1 size-4 shrink-0 accent-accent" checked={checked} disabled={key.length > 300} onChange={event => change(key, event.target.checked)} aria-label={`${group.title}: ${item}`}/>
          <span className={checked ? "text-muted line-through" : "text-foreground"}>{item}</span>
        </label></li>;
      })}</ul>}
    </section>)}
    <p role="status" aria-live="polite" className="text-xs text-muted">{saving ? "Saving changes…" : "Changes save automatically"}</p>
    {saveError && <p role="alert" className="mt-3 text-xs text-danger">{saveError} <button onClick={retry} className="text-accent underline">Retry changes</button></p>}
  </div>;
}
