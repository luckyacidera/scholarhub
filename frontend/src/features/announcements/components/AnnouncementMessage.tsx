import { useMutation, useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { ExternalLink, Megaphone, ThumbsUp } from "lucide-react";
import { apiRequest, type PageResult } from "../../../lib/api/client";
import type { AnnouncementMessage as Message } from "../types";
type Feed = InfiniteData<PageResult<Message>>;
export function AnnouncementMessage({ message, threadId, account }: { message: Message; threadId: string; account: string }) {
  const cache = useQueryClient(); const prefix = ["announcements", "thread", threadId, account];
  function update(values: Pick<Message, "likeCount" | "likedByMe">) {
    cache.setQueriesData<Feed>({ queryKey: prefix }, current => current ? { ...current, pages: current.pages.map(page => ({...page,items:page.items.map(item => item.id === message.id ? {...item,...values} : item)})) } : current);
  }
  const like = useMutation({
    mutationFn: (liked: boolean) => apiRequest<Pick<Message,"likeCount"|"likedByMe">>(`/announcements/${encodeURIComponent(message.id)}/like`, {method:"PUT",body:JSON.stringify({liked})}),
    onMutate: async liked => {
      await cache.cancelQueries({queryKey:prefix});
      const previous={likeCount:message.likeCount,likedByMe:message.likedByMe};
      update({likedByMe:liked,likeCount:Math.max(0,message.likeCount+(liked?1:-1))}); return previous;
    },
    onSuccess: values => update(values),
    onError: (_error,_liked,previous) => {if(previous)update(previous);},
  });
  return <article className="flex items-start gap-3 py-3" aria-label={message.title}>
    <span className="mt-1 flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-accent" aria-hidden="true"><Megaphone size={15}/></span>
    <div className="min-w-0 flex-1"><div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1"><p className="text-xs font-semibold">{message.provider}</p><time className="text-xs text-muted" dateTime={message.publishedAt}>{new Date(message.publishedAt).toLocaleString("en-PH",{month:"short",day:"numeric",hour:"numeric",minute:"2-digit"})}</time></div>
      <div className="rounded-lg bg-surface-muted px-4 py-3"><h3 className="break-words text-sm font-semibold leading-6">{message.title}</h3>{message.body !== message.title && <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{message.body}</p>}</div>
      <div className="mt-1 flex items-center gap-4"><button type="button" aria-pressed={message.likedByMe} aria-label={`${message.likedByMe?"Unlike":"Like"} announcement: ${message.title}`} disabled={like.isPending || account==="anonymous"} onClick={()=>like.mutate(!message.likedByMe)} className={`inline-flex min-h-10 items-center gap-1.5 rounded-sm px-1 text-xs disabled:opacity-60 ${message.likedByMe?"text-accent":"text-muted hover:text-accent"}`}><ThumbsUp size={14} fill={message.likedByMe?"currentColor":"none"}/>{message.likedByMe?"Liked":"Like"}<span className="tabular-nums" aria-label={`${message.likeCount} likes`}>{message.likeCount}</span></button>
        <a className="inline-flex min-h-10 items-center gap-1.5 text-xs text-muted hover:text-accent" href={message.officialUrl} target="_blank" rel="noopener noreferrer">Source<ExternalLink size={12}/></a>
      </div>{like.isError && <p role="alert" className="text-xs text-danger">Your reaction could not be saved. Try the like button again.</p>}
    </div>
  </article>;
}
