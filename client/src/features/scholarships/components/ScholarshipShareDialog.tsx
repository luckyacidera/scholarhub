import { useState } from "react";
import { Check, Copy, X } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Modal } from "../../../components/ConfirmationModal";
import { Button } from "../../../components/ui/button";

type Props = { scholarshipId: string; scholarshipName: string; open: boolean; onClose: () => void };

export function ScholarshipShareDialog({ scholarshipId, scholarshipName, open, onClose }: Props) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  const url = `${window.location.origin}/scholarships?selected=${encodeURIComponent(scholarshipId)}`;

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setCopyState("copied");
    } catch {
      setCopyState("error");
    }
  }

  return <Modal open={open} title="Share scholarship" onClose={onClose}>
    <button type="button" aria-label="Close share dialog" onClick={onClose} className="absolute right-4 top-4 flex size-10 items-center justify-center rounded-md text-muted hover:bg-surface-muted hover:text-foreground"><X size={18} aria-hidden="true" /></button>
    <p className="mt-2 text-sm text-muted">{scholarshipName}</p>
    <div className="mx-auto mt-6 w-fit rounded-lg bg-white p-3" role="img" aria-label={`QR code for ${scholarshipName}`}>
      <QRCodeSVG value={url} size={200} bgColor="#ffffff" fgColor="#171717" marginSize={2} />
    </div>
    <p className="mt-4 text-center text-xs text-muted">Scan to open the public scholarship listing</p>
    <div className="mt-6 flex min-w-0 gap-2">
      <input aria-label="Scholarship link" readOnly value={url} onFocus={event => event.currentTarget.select()} className="min-w-0 flex-1 rounded-md border border-border bg-surface-muted px-3 text-xs text-foreground" />
      <Button type="button" onClick={() => void copyLink()} className="min-h-10 shrink-0">
        {copyState === "copied" ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
        {copyState === "copied" ? "Copied" : "Copy link"}
      </Button>
    </div>
    {copyState === "error" && <p role="alert" className="mt-2 text-xs text-danger">Could not copy automatically. Select and copy the link above.</p>}
  </Modal>;
}
