import * as React from "react";
import { cn } from "../../lib/utils";

type Props = React.ComponentProps<"span"> & { tone?: "neutral" | "success" | "warning" };

export function Badge({ tone = "neutral", className, ...props }: Props) {
  return (
    <span
      className={cn(
        "inline-flex min-h-5 items-center gap-1 rounded-sm px-2 py-0.5 text-xs font-medium",
        tone === "neutral" && "bg-surface-muted text-muted",
        tone === "success" && "bg-surface-muted text-success",
        tone === "warning" && "bg-surface-muted text-warning",
        className,
      )}
      {...props}
    />
  );
}
