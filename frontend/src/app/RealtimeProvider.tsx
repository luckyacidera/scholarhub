import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { HubConnection, HubConnectionBuilder, HubConnectionState } from "@microsoft/signalr";
import { useQueryClient, type InfiniteData } from "@tanstack/react-query";
import { useAuth } from "./AuthProvider";
import type { PageResult } from "../lib/api/client";

type ThreadMessage = { id: string; body: string; isOfficer: boolean; createdAtUtc: string };
const RealtimeContext = createContext<HubConnection | null>(null);

export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const cache = useQueryClient();
  const [connection, setConnection] = useState<HubConnection | null>(null);
  const enabled = Boolean(user?.authenticated && user.id && user.roles.some(role => role === "Student" || role === "Osas") && !user.roles.includes("Admin"));

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let retry: ReturnType<typeof setTimeout> | undefined;
    const hub = new HubConnectionBuilder().withUrl("/api/realtime").withAutomaticReconnect({
      nextRetryDelayInMilliseconds: context => Math.min(30_000, 2_000 * 2 ** Math.min(context.previousRetryCount, 4)),
    }).build();

    hub.on("InquiryMessage", (inquiryId: string, message: ThreadMessage) => {
      const scope = message.isOfficer ? "student" : "osas";
      for (const role of [scope, message.isOfficer ? "osas" : "student"]) {
        cache.setQueryData<InfiniteData<PageResult<ThreadMessage>>>([role, "inquiry", inquiryId, "messages"], current => {
          if (!current?.pages.length || current.pages.some(page => page.items.some(item => item.id === message.id))) return current;
          return { ...current, pages: current.pages.map((page, index) => index === 0
            ? { ...page, items: [message, ...page.items], total: page.total + 1 }
            : { ...page, total: page.total + 1 }) };
        });
        void cache.invalidateQueries({ queryKey: [role, "inquiry", inquiryId], exact: true });
        void cache.invalidateQueries({ queryKey: [role, "questions"] });
      }
    });
    hub.on("InquiryChanged", () => {
      void cache.invalidateQueries({ queryKey: ["osas", "questions"] });
      void cache.invalidateQueries({ queryKey: ["osas", "overview"] });
    });
    hub.on("NotificationChanged", () => {
      void cache.invalidateQueries({ queryKey: ["student", "notifications"] });
      void cache.invalidateQueries({ queryKey: ["student", "unread-count"] });
      void cache.invalidateQueries({ queryKey: ["student", "overview"] });
    });
    hub.onreconnected(() => {
      void cache.invalidateQueries({ queryKey: ["student", "notifications"] });
      void cache.invalidateQueries({ queryKey: ["student", "unread-count"] });
      void cache.invalidateQueries({ queryKey: ["student", "questions"] });
      void cache.invalidateQueries({ queryKey: ["osas", "questions"] });
    });

    async function start() {
      try {
        await hub.start();
        if (active) setConnection(hub);
        else await hub.stop();
      } catch {
        if (active) retry = setTimeout(() => void start(), 10_000);
      }
    }
    void start();
    return () => { active = false; clearTimeout(retry); setConnection(null); void hub.stop(); };
  }, [enabled, user?.id, cache]);

  return <RealtimeContext.Provider value={connection}>{children}</RealtimeContext.Provider>;
}

export function useInquiryRealtime(inquiryId: string) {
  const connection = useContext(RealtimeContext);
  const cache = useQueryClient();
  useEffect(() => {
    if (!connection || !inquiryId) return;
    let active = true;
    const join = () => { if (active && connection.state === HubConnectionState.Connected) {
      void connection.invoke("JoinInquiry", inquiryId).then(() => {
        void cache.invalidateQueries({ queryKey: ["student", "inquiry", inquiryId, "messages"] });
        void cache.invalidateQueries({ queryKey: ["osas", "inquiry", inquiryId, "messages"] });
      }).catch(() => { /* API polling remains available. */ });
    } };
    join();
    connection.onreconnected(join);
    return () => { active = false; if (connection.state === HubConnectionState.Connected) void connection.invoke("LeaveInquiry", inquiryId).catch(() => {}); };
  }, [connection, inquiryId, cache]);
}
