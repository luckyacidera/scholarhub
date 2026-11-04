import { useCallback, useEffect, useRef, useState } from "react";
import { useMobileDrawer } from "./useMobileDrawer";

const duration = 280;

export function useMobileDrawerMotion(open: boolean, onClose: () => void) {
  const [closing, setClosing] = useState(false);
  const closeRef = useRef(onClose);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  closeRef.current = onClose;

  const requestClose = useCallback(() => {
    if (timer.current) return;
    const mobile = window.matchMedia?.("(max-width: 1023px)").matches;
    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (!mobile || reducedMotion) { closeRef.current(); return; }
    setClosing(true);
    timer.current = setTimeout(() => { timer.current = null; closeRef.current(); }, duration);
  }, []);

  useMobileDrawer(open, requestClose);
  useEffect(() => {
    if (!open && closing) setClosing(false);
  }, [open, closing]);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return { closing, requestClose };
}
