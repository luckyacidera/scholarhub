import { useEffect } from "react";

export function useMobileDrawer(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const media = window.matchMedia?.("(max-width: 1023px)");
    if (!media?.matches) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") { event.preventDefault(); onClose(); }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", onKeyDown); };
  }, [open, onClose]);
}
