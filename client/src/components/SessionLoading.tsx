import { BookOpen, LoaderCircle } from "lucide-react";

export function SessionLoading() {
  return <main id="main-content" className="grid min-h-dvh place-items-center bg-background px-6 text-foreground">
    <div role="status" aria-live="polite" className="flex flex-col items-center gap-5 text-center">
      <BookOpen size={30} strokeWidth={1.5} className="text-accent" aria-hidden="true"/>
      <div><p className="font-heading text-base font-semibold">ScholarHub</p>
        <p className="mt-2 flex items-center justify-center gap-2 text-xs text-muted"><LoaderCircle size={14} strokeWidth={1.5} className="animate-spin motion-reduce:animate-none" aria-hidden="true"/>Checking your session…</p>
      </div>
    </div>
  </main>;
}
