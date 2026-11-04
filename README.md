> **Database migration update (Windows launchers):** Both Windows starters now run EF Core migrations rather than `EnsureCreated`. The first launch on an empty database generates `InitialCreate`; later starts apply existing migrations. Use `ADD_MIGRATION.bat` to scaffold model changes. Legacy EnsureCreated databases are blocked from automatic conversion. See [`MIGRATIONS.md`](MIGRATIONS.md) for safe upgrade guidance.

# ScholarHub · React + .NET 10

Full-stack source implementation of the student-facing ScholarHub directory and OSAS administration workflows. React 19 / TypeScript / Tailwind CSS v4 on the front end; ASP.NET Core 10, Identity, EF Core 10, PostgreSQL on the backend. **The repository is a development implementation, not a security-audited production release.**

## Features

- **Public Browse:** scholarship directory, source links, verification and deadline fields, search/filter, eligibility-first preview, basic possible-fit screening, tracked eligibility and requirements checklists, announcement feed.
- **Student accounts:** registration, sign-in/out, password reset, email confirmation outside development, tracked scholarship stages (Interested / Preparing / Submitted—self-reported), eligibility and requirements checklist progress, study preferences, opt-in reminder email, account export/deletion.
- **OSAS role:** create/edit scholarship drafts (edit API), review/publish/archive with verified source and audit history; publish announcements. Only OSAS can mark as verified.
- **Administrator role:** limited user search, role assignment/removal, and recent audit events. Bootstrap happens only when development secrets are explicitly supplied.
- **Email reminders:** 7/1-day reminders for tracked scholarships with verified, published deadlines, only after profile consent and when SMTP is configured. A sent-event table reduces duplicate notices. For horizontal scaling use a transactional outbox and distributed lease.

## Requirements

- .NET 10 SDK (stable, patched), Node.js >=22.12, npm, either Docker with Compose or PostgreSQL installed on Windows. A .NET SDK and working npm registry are required to build. This environment did not provide them; no full build or integration test was executed here.
- PostgreSQL 17 is used in the bundled Docker container; recent compatible PostgreSQL versions can be installed on Windows. Windows launchers use Gmail SMTP for verification mail; no Mailpit container is started. See SETUP_WINDOWS.md.

## Run locally (macOS / Linux / WSL)

1. Copy `.env.example` to `.env`, replace `POSTGRES_PASSWORD` with a long random secret, and configure a working Gmail SMTP account. Run `docker compose up -d postgres`.
2. Copy `backend/.env.example` for reference (it is **not automatically loaded**). Export `ConnectionStrings__Postgres="Host=localhost;Port=55432;Database=scholarhub;Username=scholarhub;Password=<same password>"` and `ASPNETCORE_ENVIRONMENT=Development`. Optionally export `Bootstrap__OsasEmail` and `Bootstrap__OsasPassword` to create a development OSAS/admin user; do not commit credentials. Use `dotnet user-secrets` for actual secrets where possible.
3. From the repository root run `dotnet run --project backend/src/ScholarHub.Api --urls http://localhost:5050`. Development `CreateAndSeed=true` inserts explicitly **sample, unverified** scholarship records and notices after a migration-created schema is available. Never point it at a real database with valuable records.
4. In another terminal run `cd frontend && npm install && npm run dev` and open `http://localhost:5173`. Vite proxies `/api` to port 5050. Start the backend before the front end. Register a student account. Email confirmation is required in both development and production: retrieve the six-digit code from the recipient inbox after configuring Gmail SMTP in SETUP_WINDOWS.md.
5. Gmail SMTP is required to deliver test verification codes to actual email inboxes. The Windows launchers configure the SMTP values in a private root `.env`. For manual startup export `Email__Enabled=true`, `Email__Host=smtp.gmail.com`, `Email__Port=587`, `Email__UseStartTls=true`, `Email__Sender`, `Email__Username`, and `Email__Password`. The sample records intentionally have no dates.

## Production setup and blockers

**Do not deploy this repository as-is to real students.** Before production release:

- Run the actual SDK build and test suite, fix issues, commit the npm lockfile and generated OpenAPI client, verify all dependency advisories and conduct security testing.
- Generate and review EF migrations before production. Local Windows launchers use the pinned EF Core tool and bootstrap an initial migration only on a new empty development database. Production must use reviewed migrations and backups. See `MIGRATIONS.md`.
- Configure `ASPNETCORE_ENVIRONMENT=Production`, a managed PostgreSQL connection, `Site__PublicUrl=https://your-origin`, HTTPS with a proxy, SMTP with STARTTLS, mail credentials from a secret manager, secure data-protection key management, backups, domain verification, and a private admin provisioning process. No built-in administrator is created in production.
- Configure a real verified sender and email deliverability / unsubscribe policy. An outbox/queue with multiple-worker coordination, operational monitoring, a real mail provider, bounce handling, and reminder retries are required before depending on reminders for deadlines.
- Add production confirmation emails for migrations, domain monitoring, vulnerability scanning, integration/E2E/accessibility tests, access-review policy, backup and restore tests, privacy policy, account recovery review, and OSAS content governance.
- **Data caveat:** sample scholarship providers are real organizations, but no deadline/eligibility/award amount has been verified or inferred. Public production queries exclude sample records.

## Development checks

```bash
# React: requires dependencies installed
cd frontend
npm run typecheck
npm run build
npm test
npm audit --audit-level=moderate
npm run codegen            # needs running API /openapi/v1.json, generate schema.d.ts

# .NET: requires .NET 10 SDK + NuGet connectivity
cd ../backend
dotnet test
dotnet build src/ScholarHub.Api/ScholarHub.Api.csproj
dotnet list src/ScholarHub.Api/ScholarHub.Api.csproj package --vulnerable --include-transitive
```

The OpenAPI document is the authoritative HTTP contract; `frontend/src/lib/api/schema.d.ts` should be generated and committed after the API builds. Initial front-end transport models derive from the existing prototype types until generation is possible. No NuGet/Node dependency restore was possible in the build environment used for this handoff.

## Architecture

```
frontend/src/app                 React app shell, routes, identity context, tracking context
frontend/src/features            Student directory, eligibility, checklists, notices, profile, auth, OSAS, admin
frontend/src/lib/api/client.ts   Same-origin API requests and CSRF token handling
backend/src/ScholarHub.Domain          Invariants, entities, roles, states
backend/src/ScholarHub.Application     DTOs, ports, search/eligibility handlers
backend/src/ScholarHub.Infrastructure  EF Core/Npgsql, Identity store, email delivery and reminder service
backend/src/ScholarHub.Api             Minimal API endpoints, cookie sessions, antiforgery, policies
backend/tests/ScholarHub.Domain.Tests  Domain invariants
```

## Design rules and product boundaries

Read `docs/ui-anti-slop.md`, `docs/design-system.md`, and `docs/ui-review-checklist.md` before UI modifications. The repository retains Manrope headings, Inter body copy, and **licensed Anthropic Mono where installed**, with IBM Plex Mono fallback. It preserves a centered maximum-width directory (left list uses document scrolling; right preview sticky/scrollable on desktop). `docs/scholarhub-context.md` defines the OSAS verification boundary and makes clear ScholarHub never awards scholarships or determines final eligibility.

**Documented overrides:** custom Manrope/Inter/Mono typography overrides the original Geist font rule by explicit user request. EF migrations are now required before seeding. A new development database may generate its initial migration at first Windows startup. The front-end does not yet use a regenerated OpenAPI schema, because the API could not be run here. Tracked eligibility and requirements checklists are user-scoped in the database; preview records remain unverified fixtures.

## UI revision — tracked checklists (2026-11-02)

- Guides was removed from student navigation, the `/guides` UI redirects to Browse, and its public/officer API endpoints were disabled. Existing guide tables and legacy domain classes are retained so deployed databases are not broken by a destructive schema change.
- The desktop scholarship preview uses `lg:sticky` and a bounded panel scrollbar (`scholarship-preview-scroll`). The result list uses the browser page scrollbar.
- After a signed-in student tracks a scholarship, the preview shows two checklists: **Eligibility** (items prefixed `eligibility:` in the persisted key) and **Requirements** (existing document keys retained for progress compatibility). A checked item receives a strikethrough. State is persisted per user and scholarship through `/api/requirements/{id}`.
- Tracking is required before the API accepts checklist updates. These checks mean “reviewed/prepared”, not final eligibility or an application submission.

### Sticky detail preview and invisible scrollbars

At desktop widths (1024px+), Browse and Announcements display the details panel
with CSS `position: sticky` at a 4rem top inset and a maximum height of
`100dvh - 5rem`. The left list scrolls with the document. The right panel
scrolls independently when its content is taller than the viewport. All native
scrollbar tracks are hidden visually (including the document scrollbar), but
wheel, touch, keyboard, and programmatic scrolling remain available. On mobile,
the detail panel returns to normal document flow.

The development seed now includes six additional sample programs from DOST-SEI,
OWWA, and CHED, all linking to official program information. Existing
local development databases are augmented without duplicating seeded names.
No live intake period, verification or deadline is inferred from the examples.


## Landing and login React integration (2026-11-02)

The original React application now includes a public landing page at `/` and redesigned `/login` and `/register` pages. The 3D-style phone previews are static crops of user-provided design images, stored under `frontend/public/images/` and loaded by `PhoneArtwork.tsx`. The imagery is an explicitly requested exception to the no-decorative-illustration rule. The rest of the UI is unchanged.

Key source files: `frontend/src/features/marketing/pages/LandingPage.tsx`, `frontend/src/features/marketing/components/PhoneArtwork.tsx`, `frontend/src/features/marketing/components/MarketingHeader.tsx`, `frontend/src/features/auth/pages/AuthPage.tsx`, and `frontend/src/app/App.tsx`.

`Remember me` now passes a boolean to `/api/auth/login` and controls whether ASP.NET Core Identity issues a persistent auth cookie. The server still verifies credentials and applies its configured session security policy.

The preview images are **not** live product views or verified scholarship announcements. No real scholarship deadlines or eligibility were inferred from them. Run the API and frontend together to use real application features.

### Responsive landing and login update

The front-end landing and authentication pages now display alpha-transparent
phone artwork that merges with the page background. On mobile and tablet
screens, the illustration is smaller and centered above the text and actions;
on desktop, the original two-column layout is retained. The existing .NET 10
backend and student/OSAS routes are unchanged.

## November 2026 update — responsive auth, signup PIN, and landing research section

The landing page includes a **research-informed impact section**, using findings from the supplied *Scholarship Awareness and Information Needs Among College Students* projected dataset (108 respondents): 52% reported missing a scholarship opportunity, 78% prioritised eligibility information, and 93% considered deadline alerts useful. These are **not** ScholarHub's measured performance outcomes.

The login page has a tighter form/phone composition on desktop. Login and registration use smaller typography at narrow viewports and **no illustration on mobile**. Both retain Manrope headings, Inter body, and licensed Anthropic Mono with IBM Plex Mono fallback. The landing phone artwork remains smaller and centered above copy on mobile.

### New registration flow

1. Visit `/register`, provide first name, last name, email, and a strong password.
2. `POST /api/auth/register` creates an **unconfirmed** ASP.NET Identity account. A cryptographically generated six-digit confirmation code is emailed to the supplied address; only its salted Identity password hash is stored.
3. `/verify-email` accepts email + code and calls `POST /api/auth/confirm-email-pin`. Codes expire after **10 minutes**, with **five unsuccessful attempts** maximum.
4. `POST /api/auth/resend-confirmation` regenerates a code after a **60-second cooldown**, invalidating the previous code. Anonymous auth endpoints are also rate-limited by IP.
5. Only **email-confirmed** users may sign in, in development and production.

The password reset workflow still uses separate one-time reset links. Confirmation codes are not written to logs, localStorage, or URLs. Registration names are stored with the Identity account; the profile displays them as read-only identity data.

### Local email delivery (Gmail SMTP)

The Windows launchers prompt for a sender email and Google App Password, then configure real Gmail SMTP on port 587 with STARTTLS. Docker Compose contains **PostgreSQL only**; it does not launch Mailpit. Google App Passwords require 2-Step Verification and may be unavailable on managed accounts. Follow [`SETUP_WINDOWS.md`](SETUP_WINDOWS.md).

### Gmail SMTP configuration

For a dedicated Gmail sender, use its **SMTP submission** endpoint with STARTTLS. Set the following in .NET user secrets or deployment secrets—not in tracked configuration files:

```text
Email__Enabled=true
Email__Host=smtp.gmail.com
Email__Port=587
Email__UseStartTls=true
Email__Sender=your-sender@gmail.com
Email__Username=your-sender@gmail.com
Email__Password=<GMAIL_APP_PASSWORD_FROM_SECRET_MANAGER>
```

Example local setup from the repository root (replace only the placeholders locally):

```bash
dotnet user-secrets init --project backend/src/ScholarHub.Api
dotnet user-secrets set "Email:Enabled" "true" --project backend/src/ScholarHub.Api
dotnet user-secrets set "Email:Host" "smtp.gmail.com" --project backend/src/ScholarHub.Api
dotnet user-secrets set "Email:Port" "587" --project backend/src/ScholarHub.Api
dotnet user-secrets set "Email:UseStartTls" "true" --project backend/src/ScholarHub.Api
dotnet user-secrets set "Email:Sender" "your-sender@gmail.com" --project backend/src/ScholarHub.Api
dotnet user-secrets set "Email:Username" "your-sender@gmail.com" --project backend/src/ScholarHub.Api
dotnet user-secrets set "Email:Password" "YOUR_GMAIL_APP_PASSWORD" --project backend/src/ScholarHub.Api
```

Enable two-step verification on the sender's Google account and use a Google **App Password** where available; do **not** use the regular Google sign-in password. App passwords are restricted for some managed accounts, in which case use an OAuth2-based sender or transactional email provider. Gmail SMTP is appropriate for prototype-level verification mail; it has quotas and is **not a guarantee of delivery**. For production, add an outbox/queue, retries, delivery/bounce monitoring, and abuse controls.

Official references:
- Gmail SMTP transport: https://developers.google.com/workspace/gmail/imap/imap-smtp
- Google App Password instructions: https://support.google.com/mail/answer/185833

### Schema and deployment warning

`AppUser` now has first and last name and PIN-confirmation metadata columns. **Existing databases require a reviewed EF Core migration.** Use reviewed EF migrations to add these columns. Old `EnsureCreated` databases are not automatically upgraded. Back up any existing data before migrating. Do not run `docker compose down -v` on a database containing real student data.

The new Domain and API unit tests cover PIN shape/expiry/cooldown and input validation. Run `dotnet test` and `npm run build`, plus a real email-delivery integration check, before deployment. Compilation and Gmail delivery were not verified in this environment.

## Eligibility checker wizard (new)

Open `/eligibility` from Browse or a scholarship's details. The wizard collects academic details (year level, course, GWA expressed as **0–100 percent**, SHS strand), school type/region, basic enrollment/citizenship, optional household gross annual income and 4Ps/Listahanan information, government aid, and optional OFW/coconut farmer circumstances. Every financial/family question permits **unknown** or a blank answer. No birthdate, name, ID number or uploaded evidence is requested.

`POST /api/eligibility/screen` takes these answers and returns `possibleMatch`, `possibleMismatch` or `needsReview` for up to 50 available scholarship records. Screening is **informational**, never a final award or admission decision. It runs in memory; no wizard answers are stored, written to the account, or written to audit logs. It uses the pre-existing rate-limited and CSRF-protected API route group. A mismatch is only a possible mismatch with the published criterion; confirm the current call for applications with the provider.

Current screening rules explicitly cover TES, TDP, CHED Merit, DOST-SEI undergraduate, OWWA EDSP, OWWA ODSP and CoScho. Other programs are marked `needsReview`; the system does not invent eligibility rules. For CHED Merit it uses CMO No. 13, s. 2025 (93% GWA, ₱500,000 parental-income limit), **not** older regional website thresholds. The DOST-SEI branch references the 2027 undergraduate call. The TES branch treats 4Ps/Listahanan as a **prioritization consideration** rather than automatic eligibility. Other published rules, funding and program availability require manual review. These rules must be versioned and reviewed by OSAS before relying on them for a new academic year.

Official references:

- UniFAST TES and TDP: https://www.unifast.gov.ph/tes.html
- UniFAST current guidelines archive: https://www.unifast.gov.ph/guidelines.html
- CHED CMO No. 13, s. 2025: https://legacy.ched.gov.ph/wp-content/uploads/CMO-NO.-13-S.-2025.pdf
- DOST-SEI 2027 undergraduate FAQs: https://helpdesk.sei.dost.gov.ph/faqs
- OWWA baccalaureate/OFW scholarships: https://owwa.gov.ph/baccalaureate-courses/
- CoScho joint guidelines: https://ched.gov.ph/wp-content/uploads/20230913-JMC-No-01-S-2023-Implementing-Guidelines-of-the-Scholarship-Program-for-Coconut-Farmers-and-their-Families-CoScho.pdf

**Deadline labels:** Compare calendar days in `Asia/Manila`, not hours from now. Display the actual confirmed date as well as `Closes in N days`: green for `>=14` days, warning/yellow for `6–13` days, red for `0–5` days, red `Closed` after expiry, and neutral `Deadline not confirmed` if absent. No sample deadlines have been invented.

### Added files

- `frontend/src/features/eligibility/pages/EligibilityPage.tsx`
- `frontend/src/features/eligibility/components/{Choice,ResultRow}.tsx`
- `frontend/src/features/eligibility/api/use-eligibility-screening.ts`
- `frontend/src/features/eligibility/schema.ts`
- `frontend/src/lib/{deadline,deadline.test}.ts`
- `backend/src/ScholarHub.Application/Eligibility/EligibilityScreening.cs`
- `backend/tests/ScholarHub.Application.Tests/*`

Run `dotnet test backend/ScholarHub.slnx` and `cd frontend && npm install && npm run build && npm test` after dependencies are installed. Build/test execution still needs to be verified in a development environment with the .NET 10 SDK and npm registry access.

## Student, officer and administrator operations update (2026-11-02)

### Student screens

- `/app` is the student dashboard, backed by `GET /api/dashboard`. It shows tracked totals, preparation stages, pending deadlines, and unread notifications.
- `/app/notifications` shows database-backed messages and allows marking them read. `GET /api/notifications?page=&pageSize=`, `GET /api/notifications/unread-count`, and `PUT /api/notifications/{id}/read` are scoped to the signed-in user.
- `/app/questions` allows students to submit questions attached to a scholarship (`POST /api/questions`) and view *their own* queries and replies (`GET /api/questions`). The details pane links to this form with a scholarship ID. Do not use questions for sensitive financial records or account identifiers.
- `/app/profile` or `/app/settings` provides notification opt-in via the existing profile API, linked inbox access, account export, and account deletion.
- Scholarship-linked official notices are available at `GET /api/scholarships/{id}/announcements`, visible in the details preview. Scholarship details optionally include `benefitAmount`, `benefitDuration`, `returnService` and ordered `applicationSteps`. These remain **not confirmed** until an officer supplies source-backed text. Trackers preserve eligibility/requirements checklist behavior. Updating details invalidates existing verification and moves the listing back to draft.

### OSAS screens and API

- `/osas` shows record status counts and unanswered questions (`GET /api/osas/overview`).
- `/osas/scholarships` contains the existing draft/review/publish/archive lifecycle plus award terms and application steps, paginated listings and selection checkboxes.
- `/osas/announcements` provides publishing, list, edit and delete workflows (`GET /api/osas/announcements/manage`, `PUT/DELETE /api/osas/announcements/{id}`). Every change is audit logged; publishing a notice linked to a scholarship notifies students tracking it in-app.
- `/osas/questions` lists student questions with status filters and allows a one-time response (`GET /api/osas/questions`, `POST /api/osas/questions/{id}/reply`); the response creates a private in-app notification for that student.

### Administrator screens and API

- `/admin` shows aggregate system metrics (`GET /api/admin/overview`).
- `/admin/users` provides paginated user search, role changes (existing endpoints), and 24-hour account locking/unlocking (`POST/DELETE /api/admin/users/{id}/lock`). The administrator cannot lock their own account or remove their own Admin role. Account changes are audit logged.
- `/admin/audit` provides a read-only paginated audit history (`GET /api/admin/audit/paged`).
- **Not built-in:** database backup/restore orchestration, server observability, production health monitoring, MFA, and comprehensive incident handling. These require infrastructure and additional testing; the dashboard explicitly notes this limitation.

### Database and release notes

New EF entities: `StudentQuestion` and `InAppNotification`; new columns on `Scholarship` store program benefits, duration, return-service terms and application steps. On production-like databases, **generate and review new EF Core migrations** before starting the API. Use EF migrations to update the database schema. The Windows launcher blocks legacy `EnsureCreated` schemas.

Both OSAS and Admin endpoints use policy-based authorization. Sample preview values do not imply live scholarship information or published deadlines. The new React pages use Manrope headings, Inter body text and a font stack that uses licensed Anthropic Mono if installed, otherwise IBM Plex Mono.

### Preview

The separate file `docs/operations-ui-preview.html` is an interactive **standalone design preview**, not a compiled React build or connected database. Its role switcher shows 12 views with simulated records; it does not create users, publish notices, or send messages. To run the actual app follow the setup instructions above.

## Windows one-click local launcher

**Windows users:** after extracting the ZIP, run one of the two launchers from the project root. For Docker mode, use `RUN_WITH_DOCKER.bat`; for installed Windows PostgreSQL, use `RUN_WITHOUT_DOCKER.bat` (the original `RUN_SCHOLARHUB.bat` remains a Docker alias). Both set up Gmail SMTP, restore/build .NET, install React packages, and open API/frontend windows.

Install **.NET 10 SDK, Node.js 22.12+ with npm**, and either Docker Desktop or PostgreSQL for Windows. A Gmail account with an App Password is required for real verification emails. For details on optional officer bootstrap, Gmail SMTP variables, re-runs, and data safety, see [`SETUP_WINDOWS.md`](SETUP_WINDOWS.md). `STOP_DATABASE.bat` stops only the Docker services without deleting data. This is a development launcher, not a deployment tool.

## Separate role workspaces (November 3, 2026)

Student, OSAS Officer, and Administrator now have independent navigation, dashboards, frontend route guards, and Identity API policies. Account Management supports officer invitations, role replacement, deactivation/reactivation, locking, deletion, and last-administrator protection. Profile and account security are available to each role.

Open `http://localhost:5173` and sign in to your assigned role. All workspaces use topbar navigation. The isolated demo has been removed; scholarships and deadlines come from PostgreSQL. Full routes and security behavior are documented in [docs/role-workspaces.md](docs/role-workspaces.md), and the latest scholarship/inquiry changes are in [docs/scholarship-inquiries-update.md](docs/scholarship-inquiries-update.md).

## Expanded Philippine catalog and infinite browsing

The catalog now includes 30 additional provider-backed Philippine scholarship programs, for 34 total. Browse fetches 12 records at a time as the user approaches the end of the list, with a loading indicator, duplicate-request guards, retry, and preserved eligibility filtering. Unknown intake deadlines remain explicit. See [implementation and verification](docs/infinite-scholarships.md) and [official source references](docs/expanded-scholarship-sources.md).

## Shared scholarship announcement channels

Announcements now shows database-backed scholarship channels with independently scrollable message history, per-thread search, and persisted account likes. Its header contains only the scholarship name and application dates. The former simulated-detail reader is removed. Only published database notices are displayed; empty channels wait for an OSAS post. See [announcement threads and verification](docs/announcement-threads.md).
