import { createContext, useContext, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "./AuthProvider";
import { apiRequest } from "../lib/api/client";
import { type TrackingMap, type TrackingStage, trackingStageLabels } from "./tracking-store";
export type { TrackingStage } from "./tracking-store";
export { trackingStageLabels };

type TrackingEntry = { scholarshipId: string; stage: TrackingStage; changedAt: string };
type ContextValue = {
  tracked: TrackingMap;
  error: string;
  startTracking: (id: string) => void;
  stopTracking: (id: string) => void;
  setStage: (id: string, stage: TrackingStage) => void;
};
const TrackingContext = createContext<ContextValue | null>(null);
const key = ["account", "tracked"] as const;

export function TrackedScholarshipsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const queues = useRef(new Map<string, Promise<void>>());
  const revisions = useRef(new Map<string, number>());
  const pending = useRef(0);
  const { data } = useQuery({ queryKey: key, queryFn: () => apiRequest<TrackingEntry[]>("/tracked"), enabled: !!user?.authenticated && user.roles.includes("Student") && !user.roles.includes("Osas") && !user.roles.includes("Admin") });
  const tracked: TrackingMap = Object.fromEntries((data ?? []).map((record) => [record.scholarshipId, {
    stage: record.stage, changedAt: record.changedAt,
  }]));
  function requireSession(): boolean {
    if (user?.authenticated) return true;
    window.location.assign("/login");
    return false;
  }
  function update(id: string, next: TrackingStage | null) {
    if (!requireSession()) return;
    setError("");
    void queryClient.cancelQueries({ queryKey: key });
    const before = queryClient.getQueryData<TrackingEntry[]>(key)?.find(item => item.scholarshipId === id);
    const revision = (revisions.current.get(id) ?? 0) + 1;
    revisions.current.set(id, revision);
    queryClient.setQueryData<TrackingEntry[]>(key, current => {
      const rest = (current ?? []).filter(item => item.scholarshipId !== id);
      return next ? [...rest, { scholarshipId: id, stage: next, changedAt: new Date().toISOString() }] : rest;
    });
    pending.current++;
    // Preserve click order for each scholarship while allowing other cards to save concurrently.
    const request = (queues.current.get(id) ?? Promise.resolve()).then(async () => {
      try {
        await apiRequest<void>(`/tracked/${encodeURIComponent(id)}`, next
          ? { method: "PUT", body: JSON.stringify({ stage: next }) }
          : { method: "DELETE" });
      } catch (cause) {
        if (revisions.current.get(id) === revision) {
          queryClient.setQueryData<TrackingEntry[]>(key, current => {
            const rest = (current ?? []).filter(item => item.scholarshipId !== id);
            return before ? [...rest, before] : rest;
          });
        }
        setError(cause instanceof Error ? cause.message : "Unable to save tracking.");
      } finally {
        pending.current--;
        if (pending.current === 0) { void queryClient.invalidateQueries({ queryKey: key }); void queryClient.invalidateQueries({queryKey:["tracked-scholarships"]}); void queryClient.invalidateQueries({ queryKey: ["scholarships", "list"] }); }
      }
    });
    queues.current.set(id, request);
    void request.finally(() => { if (queues.current.get(id) === request) queues.current.delete(id); });
  }
  function stage(id: string, next: TrackingStage) { update(id, next); }
  function remove(id: string) { update(id, null); }
  return <TrackingContext.Provider value={{ tracked, error, startTracking: (id) => stage(id, "preparing"), stopTracking: remove, setStage: stage }}>{children}</TrackingContext.Provider>;
}
export function useTrackedScholarships(): ContextValue {
  const state = useContext(TrackingContext);
  if (!state) throw new Error("useTrackedScholarships must be within TrackedScholarshipsProvider");
  return state;
}
