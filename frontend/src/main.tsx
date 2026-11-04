import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App } from "./app/App";
import { AuthProvider } from "./app/AuthProvider";
import { RealtimeProvider } from "./app/RealtimeProvider";
import { TrackedScholarshipsProvider } from "./app/TrackedScholarshipsProvider";
import { isLightOnlyRoute, resolvedDark } from "./app/useTheme";
import "./styles/globals.css";

try {
  document.documentElement.classList.toggle("dark", !isLightOnlyRoute(window.location.pathname) && resolvedDark());
} catch { /* Storage optional */ }

const root = document.getElementById("root");
if (!root) throw new Error("The application root was not found.");

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
      <RealtimeProvider>
        <TrackedScholarshipsProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </TrackedScholarshipsProvider>
      </RealtimeProvider>
      </AuthProvider>
    </QueryClientProvider>
  </StrictMode>,
);
