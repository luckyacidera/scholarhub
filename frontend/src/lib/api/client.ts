export class ApiError extends Error {
  constructor(public readonly status: number, message: string) { super(message); this.name = "ApiError"; }
}

type ServerError = { title?: string; detail?: string; errors?: Record<string, string[]> };
let requestToken: string | null = null;

async function csrfToken(): Promise<string> {
  if (requestToken) return requestToken;
  const response = await fetch("/api/security/csrf", { credentials: "same-origin", cache: "no-store" });
  if (!response.ok) throw new ApiError(response.status, "Could not establish a secure session. Reload the page.");
  const data: { token: string } = await response.json();
  requestToken = data.token;
  return requestToken;
}

/** Same-origin cookie sessions; no JWT or secret is written to localStorage. */
export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const method = (options.method ?? "GET").toUpperCase();
  const headers = new Headers(options.headers);
  if (options.body) headers.set("Content-Type", "application/json");
  if (!["GET", "HEAD"].includes(method)) headers.set("X-CSRF-TOKEN", await csrfToken());
  let response = await fetch(`/api${path}`, { ...options, method, credentials: "same-origin", headers, cache: "no-store" });
  if (response.status === 400 && !["GET", "HEAD"].includes(method)) {
    // Request tokens may have expired after switching accounts. Retry once after refresh.
    const problem = (await response.clone().json().catch(() => null)) as ServerError | null;
    if (problem?.title?.includes("CSRF")) {
      requestToken = null;
      headers.set("X-CSRF-TOKEN", await csrfToken());
      response = await fetch(`/api${path}`, { ...options, method, credentials: "same-origin", headers });
    }
  }
  if (!response.ok) {
    const problem = (await response.json().catch(() => null)) as ServerError | null;
    const validation = problem?.errors ? Object.values(problem.errors).flat()[0] : undefined;
    throw new ApiError(response.status, validation ?? problem?.detail ?? problem?.title ?? `Request failed (${response.status}).`);
  }
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export type PageResult<T> = { items: T[]; page: number; pageSize: number; total: number };
