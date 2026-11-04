import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ScholarshipCombobox } from "../../../components/ScholarshipCombobox";
import { apiRequest } from "../../../lib/api/client";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import type { StudentQuestion } from "../../operations/api/use-operations";

const schema = z.object({ scholarshipId: z.string().min(1, "Choose a scholarship."), subject: z.string().trim().min(1).max(160), message: z.string().trim().min(1).max(2000) });
type Values = z.infer<typeof schema>;
type Props = { scholarshipId: string; onClose: () => void };

export function InquiryComposeDrawer({ scholarshipId, onClose }: Props) {
  const panel = useRef<HTMLElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const [closing, setClosing] = useState(false);
  const cache = useQueryClient();
  const navigate = useNavigate();
  const { register, handleSubmit, setError, setValue, watch, formState: { errors, isSubmitting } } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { scholarshipId, subject: "", message: "" } });

  function exit(action: () => void) {
    if (timer.current) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { action(); return; }
    setClosing(true);
    timer.current = setTimeout(() => { timer.current = null; action(); }, 280);
  }

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = "hidden";
    title.current?.focus();
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") { event.preventDefault(); exit(() => closeRef.current()); }
      if (event.key !== "Tab" || !panel.current) return;
      const controls = [...panel.current.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled])')];
      const first = controls[0], last = controls.at(-1);
      if (event.shiftKey && (document.activeElement === first || document.activeElement === title.current)) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", onKeyDown); if (timer.current) clearTimeout(timer.current); previousFocus?.focus(); };
  }, []);

  async function send(values: Values) {
    try {
      const inquiry = await apiRequest<StudentQuestion>("/questions", { method: "POST", body: JSON.stringify(values) });
      void cache.invalidateQueries({ queryKey: ["student", "questions"] });
      exit(() => navigate(`/app/questions/${inquiry.id}`, { replace: true }));
    } catch (error) { setError("root", { message: error instanceof Error ? error.message : "Could not send your question." }); }
  }

  return <div className="fixed inset-0 z-[60]">
    <button type="button" aria-label="Close question form" onClick={() => exit(onClose)} className={`inquiry-drawer-backdrop absolute inset-0 w-full bg-black/45 ${closing ? "inquiry-drawer-backdrop--closing" : ""}`}/>
    <section ref={panel} role="dialog" aria-modal="true" aria-labelledby="compose-title" className={`inquiry-compose-drawer absolute inset-y-0 right-0 flex w-full max-w-[560px] flex-col overflow-y-auto border-l border-border bg-surface text-foreground ${closing ? "inquiry-compose-drawer--closing" : ""}`}>
      <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-border bg-surface px-5 py-5 sm:px-7">
        <div><h2 id="compose-title" ref={title} tabIndex={-1} className="font-heading text-lg font-semibold leading-6 outline-none">Ask the scholarship office</h2><p className="mt-2 max-w-md text-xs leading-5 text-muted">Send a question about the program. Your conversation is private to you and the OSAS office.</p></div>
        <button type="button" onClick={() => exit(onClose)} className="flex size-10 shrink-0 items-center justify-center rounded-md text-muted hover:bg-surface-muted" aria-label="Close question form"><X size={18}/></button>
      </header>
      <form className="flex flex-1 flex-col px-5 py-6 sm:px-7" noValidate onSubmit={event => void handleSubmit(send)(event)}>
        <div className="space-y-5">
          <div><label htmlFor="question-scholarship" className="text-xs font-medium">Scholarship</label><ScholarshipCombobox id="question-scholarship" value={watch("scholarshipId")} onChange={id => setValue("scholarshipId", id, { shouldValidate: true })} disabled={isSubmitting} invalid={!!errors.scholarshipId}/>{errors.scholarshipId && <p role="alert" className="mt-1 text-xs text-danger">{errors.scholarshipId.message}</p>}</div>
          <div><label htmlFor="question-subject" className="text-xs font-medium">Subject</label><Input id="question-subject" className="mt-2 h-10 sm:h-10" placeholder="A short summary of your question" {...register("subject")} maxLength={160}/>{errors.subject && <p role="alert" className="mt-1 text-xs text-danger">{errors.subject.message}</p>}</div>
          <div><label htmlFor="question-message" className="text-xs font-medium">Question</label><div className="mt-2 overflow-hidden rounded-xl border border-border-strong bg-surface focus-within:border-accent focus-within:ring-1 focus-within:ring-accent">
            <textarea id="question-message" rows={7} placeholder="Write your question for the scholarship office…" className="block min-h-40 w-full resize-y bg-transparent px-4 py-3 text-sm leading-6 text-foreground placeholder:text-muted focus:outline-none" {...register("message")} maxLength={2000}/>
            <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-2 text-xs text-muted"><span>Include the specific requirement or deadline you need help with.</span><span className="shrink-0 font-mono tabular-nums">{watch("message").length}/2000</span></div>
          </div>{errors.message && <p role="alert" className="mt-1 text-xs text-danger">{errors.message.message}</p>}</div>
        </div>
        {errors.root && <p role="alert" className="mt-5 text-sm text-danger">{errors.root.message}</p>}
        <div className="mt-auto grid grid-cols-2 gap-2 border-t border-border pt-5 sm:flex sm:justify-end"><Button type="button" variant="outline" className="h-11" onClick={() => exit(onClose)}>Cancel</Button><Button type="submit" className="h-11" disabled={isSubmitting}>{isSubmitting ? "Sending…" : "Send question"}</Button></div>
      </form>
    </section>
  </div>;
}
