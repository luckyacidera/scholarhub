import * as React from "react";
import { cn } from "../../lib/utils";

type Props = React.ComponentProps<"input">;

export function Input({ className, type = "text", ...props }: Props) {
  return (
    <input
      type={type}
      className={cn("h-10 w-full rounded-md border border-border-strong bg-surface px-3 text-sm text-foreground placeholder:text-muted focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent disabled:opacity-50 sm:h-9", className)}
      {...props}
    />
  );
}
