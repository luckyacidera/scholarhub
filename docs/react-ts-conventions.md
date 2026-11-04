# Skill: React + TypeScript Front-End Conventions

## Stack
- Vite + React 19 + TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`)
- Tailwind CSS v4 + shadcn/ui (Radix primitives) + `lucide-react`
- Routing: TanStack Router or React Router (data routers). Pick one and stay consistent.
- Server state: TanStack Query. Client state: React state/context; Zustand only if truly cross-cutting.
- Forms: react-hook-form + zod (`@hookform/resolvers`)
- API client: generate types from the .NET OpenAPI document (`openapi-typescript` + `openapi-fetch`). Never hand-write DTO types that the API already defines.
- Tests: Vitest + Testing Library; Playwright for key flows
- Lint/format: ESLint (typescript-eslint, react-hooks, jsx-a11y), Prettier

## Folder structure (feature-based)
```
src/
  app/                 # router, providers, app shell
  components/ui/       # shadcn primitives (restyled to design-system.md)
  components/          # shared composed components (DeadlineLabel, VerifiedBadge...)
  features/
    scholarships/
      api/             # query/mutation hooks, query keys
      components/
      pages/
      schemas.ts       # zod schemas
      types.ts
    eligibility/
    announcements/
    saved/
    admin/
  lib/                 # api client, utils, date formatting, cn()
  styles/              # globals.css (tokens), tailwind theme
```
Features never import from other features' internals; share via `components/` or `lib/`.

## Rules
1. Function components, named exports, one component per file. Props typed with `type Props = {...}`.
2. No `any`. Use `unknown` + narrowing. Prefer discriminated unions for state (`status: "loading" | "error" | "success"`).
3. Data fetching only through query hooks in `features/*/api`. Components don't call `fetch` directly.
4. Query keys via a factory (`scholarshipKeys.list(filters)`). Handle loading (skeleton), empty, error (with retry), and success in every data view.
5. Filters live in the URL search params (shareable, back-button friendly), validated with zod.
6. Derive, don't sync: avoid `useEffect` for state that can be computed during render.
7. Use `cn()` (clsx + tailwind-merge) for class composition. No inline styles except dynamic values. No arbitrary values (`w-[137px]`) unless justified.
8. Dates: store ISO strings, format with `Intl.DateTimeFormat` in one `formatDate` util; `Asia/Manila` display where relevant. Relative time via `Intl.RelativeTimeFormat`.
9. Accessibility: every interactive element is a real `button`/`a`; images have `alt`; forms have labels; dialogs trap focus (use Radix).
10. Performance: route-level code splitting (`lazy`), memoize only when profiled, virtualize lists > 200 rows.
11. Errors: API returns RFC 9457 `ProblemDetails`; map to field errors in forms and to inline messages elsewhere. An error boundary per route.
12. Auth: access token handling per backend decision (prefer httpOnly cookie sessions); route guards by role (`student`, `osas`, `admin`).

## Component template
```tsx
import { cn } from "@/lib/utils";

type DeadlineLabelProps = {
  date: string; // ISO 8601
  className?: string;
};

export function DeadlineLabel({ date, className }: DeadlineLabelProps) {
  const target = new Date(date);
  const days = Math.ceil((target.getTime() - Date.now()) / 86_400_000);
  const tone =
    days < 0 ? "text-[--danger]" : days <= 7 ? "text-[--warning]" : "text-[--text-muted]";

  return (
    <span className={cn("text-sm tabular-nums", tone, className)}>
      {formatDate(target)}
      <span className="ml-1.5 text-[--text-subtle]">
        {days < 0 ? "passed" : days === 0 ? "today" : `in ${days} days`}
      </span>
    </span>
  );
}
```

## Page composition rule
Pages are thin: they compose feature components and own layout only. Layout = heading row (h1 + primary action) → optional filter bar → content (list/table) → pagination. No hero sections inside the app.

## Output requirements when generating front-end code
- Provide full file paths, imports, and types.
- Include loading, empty, and error states.
- Use only tokens from `design-system.md`. No hard-coded hex colors.
- State which shadcn components must be installed (`npx shadcn@latest add ...`).
