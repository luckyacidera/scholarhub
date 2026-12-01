import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Trash2 } from "lucide-react";
import { Button } from "./ui/button";

export function Modal({ open, title, onClose, busy = false, children }: {
  open: boolean; title: string; onClose: () => void; busy?: boolean; children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    const previous = document.activeElement as HTMLElement | null;
    dialog.showModal();
    return () => { dialog.close(); previous?.focus(); };
  }, [open]);
  return createPortal(<dialog ref={ref} aria-modal="true" aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); if (!busy) onClose(); }}
    className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-lg border border-border bg-surface p-6 text-foreground backdrop:bg-black/35">
    <h2 id={titleId} className="text-lg font-semibold">{title}</h2>{children}
  </dialog>, document.body);
}

/** Reject on failure to retain the dialog and show its error. */
export function ConfirmationModal({ open, title, description, onClose, onConfirm,
  confirmLabel = "Delete", disabled = false, children }: {
  open: boolean; title: string; description: string; onClose: () => void;
  onConfirm: () => Promise<unknown> | unknown; confirmLabel?: string;
  disabled?: boolean; children?: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { if (open) setError(""); }, [open]);
  async function confirm() {
    if (busy || disabled) return;
    setBusy(true); setError("");
    try { await onConfirm(); onClose(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Unable to delete. Please try again."); }
    finally { setBusy(false); }
  }
  return <Modal open={open} title={title} onClose={onClose} busy={busy}>
    <p className="mt-3 text-sm leading-6 text-muted">{description}</p>
    <fieldset disabled={busy} className="mt-4">{children}</fieldset>
    {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
    <div className="mt-6 flex justify-end gap-3">
      <Button type="button" variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
      <Button type="button" variant="dangerOutline" disabled={busy || disabled} onClick={() => void confirm()}>
        <Trash2 size={16} aria-hidden="true"/>{busy ? "Deleting…" : confirmLabel}
      </Button>
    </div>
  </Modal>;
}
