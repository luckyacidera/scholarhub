import { useSyncExternalStore } from "react";

const key = "scholarhub-demo-theme";
const eventName = "scholarhub-theme-change";
export type ThemeMode = "system" | "dark" | "light";
const validMode = (value: string | null): ThemeMode => value === "dark" || value === "system" ? value : "light";
let mode: ThemeMode = "light";
try { mode = validMode(window.localStorage.getItem(key)); } catch { /* Storage is optional. */ }
const media = typeof window.matchMedia === "function" ? window.matchMedia("(prefers-color-scheme: dark)") : null;
export const resolvedDark = () => mode === "dark" || (mode === "system" && Boolean(media?.matches));
export const isLightOnlyRoute = (path: string) =>
  ["/verify-email", "/forgot-password", "/reset-password"].includes(path);

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === key || event.key === null) { mode = validMode(event.newValue); listener(); }
  };
  window.addEventListener(eventName, listener);
  window.addEventListener("storage", onStorage);
  media?.addEventListener("change", listener);
  return () => {
    window.removeEventListener(eventName, listener);
    window.removeEventListener("storage", onStorage);
    media?.removeEventListener("change", listener);
  };
}

export function useTheme() {
  // Include resolved appearance so system preference changes trigger a render.
  const snapshot = useSyncExternalStore(subscribe, () => `${mode}:${resolvedDark()}`, () => "light:false");
  function setTheme(next: ThemeMode) {
    mode = next;
    try { window.localStorage.setItem(key, next); } catch { /* Storage is optional. */ }
    window.dispatchEvent(new Event(eventName));
  }
  return { mode: snapshot.split(":")[0] as ThemeMode, dark: snapshot.endsWith(":true"), setTheme,
    toggleTheme: () => setTheme(resolvedDark() ? "light" : "dark") };
}
