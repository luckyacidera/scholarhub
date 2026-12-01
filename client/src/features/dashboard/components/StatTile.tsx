import type { LucideIcon } from "lucide-react";
import { cn } from "../../../lib/utils";

export type StatTileProps = {
  label: string;
  value: number;
  icon: LucideIcon;
  highlight?: boolean;
};

export function StatTile({ label, value, icon: Icon, highlight = false }: StatTileProps) {
  const amber = highlight && value > 0;
  return <div className={cn("dashboard-stat-tile flex min-h-12 min-w-0 items-center justify-between gap-2 rounded-xl p-3", amber && "dashboard-stat-tile--amber")}>
    <span className={cn("dashboard-stat-label flex min-w-0 items-center gap-1.5 text-xs leading-4", amber && "dashboard-stat-label--amber")}>
      <Icon size={15} strokeWidth={1.7} className="shrink-0" aria-hidden="true"/>
      <span className="truncate whitespace-nowrap">{label}</span>
    </span>
    <span className={cn("dashboard-stat-value shrink-0 font-heading text-xl font-semibold leading-6 tabular-nums", value === 0 ? "dashboard-stat-value--zero" : amber && "dashboard-stat-value--amber")}>{value}</span>
  </div>;
}
