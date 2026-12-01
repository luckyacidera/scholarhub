import { useEffect, useId, useRef, useState } from "react";
import { Check, ListChecks, X } from "lucide-react";
import { Button } from "./ui/button";
import {
  trackingStageLabels,
  type TrackingStage,
  useTrackedScholarships,
} from "../app/TrackedScholarshipsProvider";

function TrackingStagePicker({ value, onChange, id, compact = false }: { value: TrackingStage; onChange: (stage: TrackingStage) => void; id?: string; compact?: boolean }) {
  const [open,setOpen] = useState(false);
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const stages = Object.keys(trackingStageLabels) as TrackingStage[];
  const [active,setActive] = useState(0);
  useEffect(()=>{if(!open)return;function outside(event:PointerEvent){if(!root.current?.contains(event.target as Node))setOpen(false);}document.addEventListener("pointerdown",outside);return()=>document.removeEventListener("pointerdown",outside);},[open]);
  function choose(stage: TrackingStage) { onChange(stage);setOpen(false);trigger.current?.focus(); }
  return <div ref={root} className="relative h-full min-w-0 flex-1">
    <button ref={trigger} id={id} type="button" role="combobox" aria-label="Tracking progress" aria-expanded={open} aria-haspopup="listbox" aria-controls={listId} aria-activedescendant={open?`${listId}-${active}`:undefined}
      className="h-full w-full min-w-0 truncate rounded-md px-3 text-left text-xs text-foreground focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-accent"
      onClick={()=>{setActive(stages.indexOf(value));setOpen(current=>!current);}}
      onKeyDown={event=>{if(event.key==="Escape"&&open){event.preventDefault();event.stopPropagation();setOpen(false);}if(event.key==="ArrowDown"||event.key==="ArrowUp"){event.preventDefault();setOpen(true);setActive(current=>Math.max(0,Math.min(stages.length-1,current+(event.key==="ArrowDown"?1:-1))));}if(event.key==="Enter"&&open){event.preventDefault();if(stages[active])choose(stages[active]);}}}>{trackingStageLabels[value]}</button>
    {open&&<div role="listbox" id={listId} aria-label="Tracking stages" className={`absolute left-0 top-full z-30 mt-2 min-w-0 overflow-hidden rounded-xl border border-border bg-surface p-1.5 text-foreground shadow-xl ${compact ? "-right-10" : "right-0"}`}>
      {stages.map((stage,index)=><button type="button" role="option" tabIndex={-1} id={`${listId}-${index}`} key={stage} aria-selected={value===stage} onPointerDown={event=>event.preventDefault()} onClick={()=>choose(stage)} onMouseEnter={()=>setActive(index)} title={trackingStageLabels[stage]} className={`group flex min-h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-xs transition-colors ${active===index?"bg-accent-subtle text-accent":"text-foreground hover:bg-surface-muted"}`}><span className={`h-1.5 w-1.5 shrink-0 rounded-full ${value===stage ? "bg-accent" : "bg-border-strong group-hover:bg-accent"}`} aria-hidden="true"/><span className="min-w-0 flex-1 truncate">{trackingStageLabels[stage]}</span>{value===stage&&<Check size={14} className="shrink-0" aria-hidden="true"/>}</button>)}
    </div>}
  </div>;
}

type Props = { scholarshipId: string; compact?: boolean };

export function TrackingControls({ scholarshipId, compact = false }: Props) {
  const { tracked, startTracking, stopTracking, setStage } = useTrackedScholarships();
  const record = tracked[scholarshipId];

  if (!record) {
    return (
      <Button type="button" variant="outline" className={compact ? "h-10 min-h-10 min-w-0 px-1.5 text-[11px] leading-4 sm:h-12 sm:min-h-12 sm:px-2 sm:text-xs" : undefined} onClick={() => startTracking(scholarshipId)}>
        <ListChecks size={16} strokeWidth={1.5} aria-hidden="true" /> Track scholarship
      </Button>
    );
  }

  if (compact) return <div className="flex h-10 min-w-0 items-center rounded-md border border-border-strong bg-surface focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent sm:h-12">
    <TrackingStagePicker compact value={record.stage} onChange={stage=>setStage(scholarshipId,stage)}/>
    <button type="button" className="flex h-full w-10 shrink-0 items-center justify-center text-muted hover:bg-surface-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-accent" onClick={() => stopTracking(scholarshipId)} aria-label="Stop tracking this scholarship"><X size={14} aria-hidden="true" /></button>
  </div>;

  return (
    <div className="mt-5 border-t border-border pt-5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={`tracking-stage-${scholarshipId}`} className="text-xs font-medium">Tracking progress</label>
        <button type="button" className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-2 text-xs text-muted hover:text-foreground" onClick={() => stopTracking(scholarshipId)} aria-label="Stop tracking this scholarship">
          <X aria-hidden="true" size={14} strokeWidth={1.5} /> Stop tracking
        </button>
      </div>
      <div className="mt-1 h-10 rounded-md border border-border-strong bg-surface"><TrackingStagePicker id={`tracking-stage-${scholarshipId}`} value={record.stage} onChange={stage=>setStage(scholarshipId,stage)}/></div>
      <p className="mt-2 text-xs leading-5 text-muted">Your personal note, saved to your account. This is not an application status from the provider.</p>
    </div>
  );
}
