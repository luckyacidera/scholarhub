import { createContext, useContext, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "../lib/api/client";

export type AuthUser = { authenticated: boolean; id: string | null; email: string | null; firstName?: string | null; lastName?: string | null; roles: string[] };
type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};
const AuthContext = createContext<AuthContextValue | null>(null);
const authKey = ["auth", "me"] as const;

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [signedOut, setSignedOut] = useState(false);
  const { data, isPending } = useQuery({ queryKey: authKey, queryFn: () => apiRequest<AuthUser>("/auth/me"), enabled: !signedOut, staleTime: 0, refetchOnWindowFocus: "always", retry: 1 });
  const refresh = async () => { setSignedOut(false); await queryClient.invalidateQueries({ queryKey: authKey }); };
  const logout = async () => {
    setSignedOut(true);
    await queryClient.cancelQueries();
    queryClient.setQueryData<AuthUser>(authKey, { authenticated: false, id: null, email: null, roles: [] });
    // Remove private query results before switching accounts on this device.
    for (const prefix of ["account", "student", "osas", "admin", "dashboard", "tracking", "requirements", "announcements"]) {
      queryClient.removeQueries({ queryKey: [prefix] });
    }
    await apiRequest<void>("/auth/logout", { method: "POST" });
  };
  return <AuthContext.Provider value={{ user: signedOut ? null : data ?? null, loading: !signedOut && isPending, refresh, logout }}>{children}</AuthContext.Provider>;
}
export function useAuth(): AuthContextValue {
  const state = useContext(AuthContext);
  if (!state) throw new Error("useAuth must be used within AuthProvider");
  return state;
}
