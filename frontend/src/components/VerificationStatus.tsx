import { Check, CircleHelp } from "lucide-react";
import { Badge } from "./ui/badge";
import { formatDate } from "../lib/date";

type Props = { verifiedAt: string | null };

export function VerificationStatus({ verifiedAt }: Props) {
  if (!verifiedAt) {
    return (
      <Badge title="This listing has not been verified by an authorized OSAS officer.">
        <CircleHelp aria-hidden="true" size={12} strokeWidth={1.5} /> Not verified
      </Badge>
    );
  }
  return (
    <Badge tone="success" title={`Checked against official source on ${formatDate(verifiedAt)}`}>
      <Check aria-hidden="true" size={12} strokeWidth={1.5} /> Verified
    </Badge>
  );
}
