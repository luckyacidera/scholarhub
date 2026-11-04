import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { LogOut, UserRound } from "lucide-react";

export function ProfilePopover({ profilePath, onSignOut }: { profilePath: string; onSignOut: () => void }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const location = useLocation();
  useEffect(() => { setOpen(false); }, [location.pathname]);
  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) { if (!root.current?.contains(event.target as Node)) setOpen(false); }
    function escape(event: KeyboardEvent) { if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); } }
    document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);
  return <div ref={root} className="relative">
    <button ref={trigger} type="button" aria-label="Profile" title="Profile" aria-expanded={open} aria-controls={id} onClick={() => setOpen(value => !value)} className="flex size-10 items-center justify-center rounded-md text-muted hover:bg-surface-muted hover:text-accent"><UserRound size={18} aria-hidden="true"/></button>
    {open && <nav id={id} aria-label="Account options" className="absolute right-0 top-12 z-40 w-48 border border-border bg-surface p-1 shadow-lg">
      <Link to={profilePath} onClick={() => setOpen(false)} className="flex min-h-10 items-center gap-2 rounded px-3 text-sm hover:bg-surface-muted"><UserRound size={16} aria-hidden="true"/>My Profile</Link>
      <button type="button" onClick={() => { setOpen(false); onSignOut(); }} className="flex min-h-10 w-full items-center gap-2 rounded px-3 text-left text-sm text-danger hover:bg-surface-muted"><LogOut size={16} aria-hidden="true"/>Sign Out</button>
    </nav>}
  </div>;
}
