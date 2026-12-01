import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useInfiniteQuery, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { ArrowLeft, MessageSquareText, Send } from "lucide-react";
import { apiRequest, ApiError, type PageResult } from "../../../lib/api/client";
import { Button } from "../../../components/ui/button";
import type { StudentQuestion } from "../../operations/api/use-operations";
import { inquiryReference } from "../components/InquiryTable";
import { useMobileDrawerMotion } from "../../../components/useMobileDrawerMotion";
import { cn } from "../../../lib/utils";
import { InquiryThreadSkeleton } from "../../../components/LoadingSkeletons";
import { useInquiryRealtime } from "../../../app/RealtimeProvider";
type ThreadMessage = { id: string; body: string; isOfficer: boolean; createdAtUtc: string };
const sentTime = new Intl.DateTimeFormat("en-PH", { timeZone: "Asia/Manila", year: "numeric", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", hour12: true });

type MessageBubbleProps = { id: string; author: string; body: string; sentAt: string; office: boolean; revealed: boolean; onToggle: () => void; label?: string };
function MessageBubble({ id, author, body, sentAt, office, revealed, onToggle, label }: MessageBubbleProps) {
  return <section aria-label={label} className={`flex flex-col py-3 ${office ? "items-start" : "items-end"}`}>
    <button type="button" aria-expanded={revealed} onClick={onToggle} className={`inquiry-message text-left ${office ? "inquiry-message--officer" : "inquiry-message--student"}`}>
      <span className="block text-xs font-semibold">{office && <MessageSquareText size={15} className="mr-1.5 inline-block align-[-2px]" aria-hidden="true"/>}{author}</span>
      <span className="mt-2 block whitespace-pre-wrap text-sm leading-6">{body}</span>
    </button>
    {revealed && <time id={`message-time-${id}`} className="mt-1.5 px-1 text-[11px] text-muted" dateTime={sentAt}>{sentTime.format(new Date(sentAt))}</time>}
  </section>;
}
export function InquiryThreadPage({ officer = false, admin = false }: { officer?: boolean; admin?: boolean }) {
  const { id = "" } = useParams(); const cache = useQueryClient(); const [reply, setReply] = useState(""); const [error, setError] = useState(""); const [sending, setSending] = useState(false);
  useInquiryRealtime(id);
  const [revealedTime, setRevealedTime] = useState<string | null>(null);
  const composer = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const base = admin ? "/admin/questions" : officer ? "/osas/questions" : "/app/questions"; const endpoint = admin ? "/admin/questions" : officer ? "/osas/questions" : "/questions";
  const scope = admin ? "admin" : officer ? "osas" : "student";
  const { closing, requestClose } = useMobileDrawerMotion(true, () => navigate(base));
  const inquiry = useQuery({ queryKey: [scope, "inquiry", id], queryFn: () => apiRequest<StudentQuestion>(`${endpoint}/${encodeURIComponent(id)}`), retry: false, refetchInterval: 30_000 });
  const messages = useInfiniteQuery({ queryKey: [scope, "inquiry", id, "messages"], initialPageParam: 1, enabled: !!inquiry.data,
    queryFn: ({ pageParam, signal }) => apiRequest<PageResult<ThreadMessage>>(`${endpoint}/${encodeURIComponent(id)}/messages?page=${pageParam}&pageSize=30`, { signal }),
    getNextPageParam: page => page.page * page.pageSize < page.total ? page.page + 1 : undefined, refetchInterval: 30_000 });
  const conversation = [...new Map(messages.data?.pages.flatMap(page => page.items).map(item => [item.id,item]) ?? []).values()].sort((a,b)=>a.createdAtUtc.localeCompare(b.createdAtUtc) || a.id.localeCompare(b.id));
  useEffect(()=>{setReply("");setError("");setRevealedTime(null);if (composer.current) composer.current.textContent = "";},[id]);
  function toggleTime(messageId: string) { setRevealedTime(current => current === messageId ? null : messageId); }
  async function respond(event: FormEvent) {
    event.preventDefault(); if (sending || !reply.trim()) return; setSending(true); setError("");
    try {
      const sent = await apiRequest<ThreadMessage>(`${endpoint}/${encodeURIComponent(id)}/messages`, { method: "POST", body: JSON.stringify({ reply: reply.trim() }) });
      cache.setQueryData<InfiniteData<PageResult<ThreadMessage>>>([scope, "inquiry", id, "messages"], current => {
        if (!current?.pages.length || current.pages.some(page => page.items.some(item => item.id === sent.id))) return current;
        return { ...current, pages: current.pages.map((page, index) => index === 0
          ? { ...page, items: [sent, ...page.items], total: page.total + 1 }
          : { ...page, total: page.total + 1 }) };
      });
      setReply("");
      if (composer.current) composer.current.textContent = "";
      void cache.invalidateQueries({ queryKey: [scope, "inquiry", id], exact: true });
      void cache.invalidateQueries({ queryKey: [scope, "questions"] });
    }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not send the response."); } finally { setSending(false); }
  }
  function handleComposerKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.closest("form")?.requestSubmit(); }
    if (event.key === "Enter" && event.shiftKey) { event.preventDefault(); insertComposerText("\n"); }
  }
  function insertComposerText(text: string) {
    const selection = window.getSelection();
    if (!selection?.rangeCount || !composer.current) return;
    const remaining = 2000 - (composer.current.textContent?.length ?? 0) + selection.toString().length;
    const range = selection.getRangeAt(0);
    range.deleteContents();
    const node = document.createTextNode(text.slice(0, Math.max(0, remaining)));
    range.insertNode(node);
    range.setStartAfter(node); range.collapse(true);
    selection.removeAllRanges(); selection.addRange(range);
    setReply(composer.current.textContent ?? "");
  }
  function handleComposerPaste(event: ClipboardEvent<HTMLDivElement>) {
    event.preventDefault();
    insertComposerText(event.clipboardData.getData("text/plain"));
  }
  return <><button type="button" className={cn("mobile-drawer-backdrop", closing && "mobile-drawer-backdrop--closing")} onClick={requestClose} aria-label="Close inquiry thread"/><main id="main-content" className={cn("mobile-detail-drawer mobile-inquiry-drawer mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-6xl flex-col px-4 pt-8 sm:px-6", closing && "mobile-detail-drawer--closing")}>
    <button type="button" onClick={requestClose} className="inline-flex min-h-10 items-center gap-2 text-xs text-muted hover:text-accent"><ArrowLeft size={15}/>Back to {officer || admin ? "inquiries" : "questions"}</button>
    {inquiry.isPending ? <InquiryThreadSkeleton/> : inquiry.isError ? <section className="mt-8"><h1 className="text-xl font-semibold">{inquiry.error instanceof ApiError && inquiry.error.status === 404 ? "Inquiry not found" : "Could not load this inquiry"}</h1><p className="mt-3 text-sm text-muted">This inquiry may be unavailable or belong to another account.</p><Button variant="outline" className="mt-4" onClick={() => void inquiry.refetch()}>Retry</Button></section> : <>
      <div className="mt-5 border-b border-border pb-6"><div className="flex flex-wrap items-center justify-between gap-3"><p className="font-mono text-xs text-muted">{inquiryReference(inquiry.data.id)}</p><span className={`text-xs ${inquiry.data.status === "Answered" ? "text-success" : "text-muted"}`}>{inquiry.data.status === "Answered" ? "Answered" : "Awaiting reply"}</span></div><h1 className="mt-3 text-2xl font-semibold">{inquiry.data.subject}</h1><p className="mt-2 text-sm text-muted">{inquiry.data.scholarshipName}</p></div>
      <MessageBubble id="question" label="Student question" author={officer || admin ? "Student" : "You"} body={inquiry.data.message} sentAt={inquiry.data.createdAtUtc} office={false} revealed={revealedTime === "question"} onToggle={() => toggleTime("question")}/>
      {inquiry.data.reply ? <MessageBubble id="office-response" label="Scholarship office response" author="Scholarship office" body={inquiry.data.reply} sentAt={inquiry.data.repliedAtUtc ?? inquiry.data.createdAtUtc} office revealed={revealedTime === "office-response"} onToggle={() => toggleTime("office-response")}/> : null}
      {messages.hasNextPage && <Button variant="outline" size="sm" className="mt-5" disabled={messages.isFetchingNextPage} onClick={()=>void messages.fetchNextPage({cancelRefetch:false})}>{messages.isFetchingNextPage ? "Loading…" : "Earlier replies"}</Button>}
      {messages.isPending && <InquiryThreadSkeleton/>}
      {messages.isError && <p role="alert" className="py-5 text-sm">Could not load replies. <button type="button" className="text-accent" onClick={()=>void messages.refetch()}>Retry</button></p>}
      <div aria-label="Inquiry replies">{conversation.map(item=><MessageBubble key={item.id} id={item.id} author={item.isOfficer ? "Scholarship office" : officer || admin ? "Student" : "You"} body={item.body} sentAt={item.createdAtUtc} office={item.isOfficer} revealed={revealedTime === item.id} onToggle={() => toggleTime(item.id)}/>)}</div>
      <form className="inquiry-reply-composer sticky bottom-0 z-10 mt-auto border-t border-border bg-background py-3 pb-[calc(.75rem+env(safe-area-inset-bottom))]" onSubmit={event => void respond(event)}>
        {error && <p role="alert" className="mb-2 text-xs text-danger">{error}</p>}
        <div className="flex items-end gap-2 rounded-2xl border border-border-strong bg-surface p-1.5 focus-within:border-accent">
          <div ref={composer} id="inquiry-response" role="textbox" tabIndex={0} aria-label={officer || admin ? "Office response" : "Your reply"} aria-multiline="true" contentEditable={!sending} suppressContentEditableWarning onInput={event => { const text = event.currentTarget.textContent ?? ""; if (!text.trim()) event.currentTarget.textContent = ""; setReply(text.slice(0, 2000)); }} onKeyDown={handleComposerKey} onPaste={handleComposerPaste} data-placeholder="Send a message" className="inquiry-reply-input min-h-9 min-w-0 flex-1 overflow-y-auto px-3 py-2 text-sm leading-5 outline-none"/>
          <Button type="submit" size="icon" className="size-9 shrink-0 rounded-xl" aria-label="Send reply" disabled={sending || !reply.trim()}>{sending ? <span className="text-xs">…</span> : <Send size={16}/>}</Button>
        </div>
      </form>
    </>}
  </main></>;
}
