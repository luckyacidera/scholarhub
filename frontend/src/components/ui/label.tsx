import * as React from "react";
import { cn } from "../../lib/utils";

type Props = React.ComponentProps<"label">;

export function Label({ className, htmlFor, children, ...props }: Props) {
  return <label htmlFor={htmlFor} className={cn("block text-xs font-medium text-muted", className)} {...props}>{children}</label>;
}
