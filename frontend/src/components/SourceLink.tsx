import { ExternalLink } from "lucide-react";

type Props = { href: string; domain: string; className?: string };

export function SourceLink({ href, domain, className }: Props) {
  return (
    <a
      className={className ?? "inline-flex items-center gap-1 text-accent underline-offset-4 hover:underline"}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`Open official source at ${domain} in a new tab`}
    >
      Official source <ExternalLink aria-hidden="true" size={14} strokeWidth={1.5} />
      <span className="sr-only">({domain})</span>
    </a>
  );
}
