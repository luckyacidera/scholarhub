# ScholarHub React front end

This is the React 19 + TypeScript + Vite + Tailwind CSS v4 front end of the **full-stack ScholarHub** application. It calls the .NET 10 API in `../backend/` through Vite's `/api` proxy. It is not a standalone HTML prototype.

## Run with the backend

Follow the repository root `README.md` to start PostgreSQL and the .NET API, then run:

```bash
cd frontend
npm install
npm run dev
```

## Routes

- `/` — landing page with the user-supplied diagonal phone imagery.
- `/login` and `/register` — React forms wired to `/api/auth/login` and `/api/auth/register`, using secure ASP.NET Core Identity cookie sessions.
- `/forgot-password`, `/reset-password`, `/verify-email` — account flows.
- `/scholarships` — public directory, with a sticky desktop details panel.
- `/announcements` — announcements list and detail preview.
- `/app/tracked`, `/app/profile` — account-backed tracking and preferences.
- `/osas`, `/admin` — officer and administrator screens.

Guides is removed. The legacy `/guides` route redirects to Browse.

## Marketing assets and typography

`public/images/landing-phone.png` and `public/images/login-phone.png` are cropped from the **user-supplied ScholarHub mockup images** and included in the React asset pipeline. The screenshots are illustrative and do not fetch scholarship data. The authenticated application continues to use real API data.

Manrope is used for headings, Inter for UI and body copy, and Anthropic Mono only if available on a licensed device (IBM Plex Mono is the loaded fallback). Design tokens and themes remain in `src/styles/globals.css`.

The decorative, diagonal phone image is a documented exception to `docs/ui-anti-slop.md` section 1, explicitly requested by the user for the public landing/login screens. The app's directory, administration, and authenticated screens retain the minimal, border-first system.

## Checks

```bash
npm run build
npm run test
npm run lint
npm audit --audit-level=moderate
```

The user interface is not itself a scholarship provider: the official source controls deadlines and eligibility decisions.

## Landing and authentication responsiveness (2 November 2026)

- The `/` landing page and `/login` and `/register` screens use the same
  Manrope, Inter, and Anthropic Mono/IBM Plex Mono fallback design tokens.
- The product-phone illustrations in `public/images/` now have transparent
  backgrounds, so the page background shows naturally through the image edges.
- Under the 1024px `lg` breakpoint the phone preview comes **first**, centered,
  with a smaller maximum width. The landing headline, description, and CTA
  actions are centered; authentication field labels remain left-aligned for
  accessibility.
- At `lg` and wider, the landing content returns to text-left / phone-right,
  and the auth form returns to form-left / phone-right.
- The phone illustrations are static design previews, not live app UI. The
  authentication form continues to call the .NET API.

## Sign up and confirmation update

- `/register` is a dedicated form with first name, last name, email and password.
- `/verify-email` accepts the six-digit code sent by the backend. The confirmation form also allows requesting a new code, respecting the server-side cooldown.
- All sign-in, registration, and confirmation views hide decorative phone artwork on mobile. Login and registration share a close desktop form/phone layout.
- The landing page includes survey context and clearly separates research findings from measured product outcomes.
