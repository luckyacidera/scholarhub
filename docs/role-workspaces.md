# Role workspaces — implementation and verification

Updated: November 3, 2026 (Asia/Singapore).

## Open the application

Open http://localhost:5173 and sign in with an existing account. The API runs at http://localhost:5050. `/home` routes to the assigned dashboard. All three roles now use responsive topbar navigation. The isolated preview and in-browser fixture transport have been removed.

See [scholarship-inquiries-update.md](scholarship-inquiries-update.md) for the latest persisted deadlines, fast checklist saves, and inquiry table/modal/thread changes.

Latest catalog expansion and infinite-scroll verification: [infinite-scholarships.md](infinite-scholarships.md).

Shared announcement channel behavior and migration: [announcement-threads.md](announcement-threads.md).

## Workspaces and permissions

| Role | Dashboard | Navigation | Backend policy |
| --- | --- | --- | --- |
| Student | `/app` — tracked programs, checklist counters/progress, upcoming deadlines | Dashboard, Browse, Tracked, Questions, Profile | `StudentOnly` |
| OSAS Officer | `/osas` — draft/review/published statistics, pending inquiries | Dashboard, Scholarships, Inquiries, Announcements, Profile | `OsasOnly` |
| Administrator | `/admin` — system totals and recent officer activity | Dashboard, Account Management, Audit Logs, Settings, Profile | `AdminOnly` |

Frontend role resolution is Admin > Osas > Student for legacy multi-role accounts. API policies use the same precedence: administrators do not implicitly gain officer or student operations. Unassigned accounts fail closed. Role updates replace all roles with one approved role. Frontend redirects happen before a forbidden page mounts; backend checks remain authoritative.

Public scholarship/announcement reads and anonymous screening retain their existing behavior. Student-specific saved profiles, tracking, checklists, dashboard, notifications, and inquiries require `StudentOnly`. Every inquiry query and personal checklist query is scoped to the authenticated student's ID.

Officer publishing supports create, edit, submit for review, verify/publish, archive, and draft deletion. Published records must be archived rather than deleted; linked records prevent deletion. Editing clears verification and returns a record to draft. Announcements retain CRUD and now select linked scholarships by name. Students also select scholarships by name when asking questions. Concurrent officer answers are protected by an EF concurrency token on inquiry status; duplicate answers return 409.

## Account management

- Paginated name/email search, row selection, and keyboard-operable kebab disclosures.
- Officer invitations create only Osas accounts using a random, undisclosed password and send a password-setup link. Unknown `role` properties cannot elevate an invitation to administrator.
- Role replacement, persistent deactivation/reactivation, 24-hour locking/unlocking (including failed-attempt reset), and permanent deletion.
- Actions require a separate confirmation step. Deletion requires typing the target email. Own-account destructive actions and role changes are disabled in the UI and rejected by the server.
- All access changes run inside a PostgreSQL transaction under the same advisory transaction lock. Actor state is reloaded after taking the lock, and permissions are rechecked from the database. Demotion, deactivation, locking, deletion, and password-confirmed self-deletion cannot eliminate the last active, confirmed, unlocked administrator. Concurrent administrators cannot demote each other and leave the system without an administrator.
- Identity security stamps change on account-access changes. Cookie validation runs on every request and additionally rejects inactive/locked users. Existing sessions therefore lose access on the next request. See [Microsoft's Identity security-stamp implementation](https://github.com/dotnet/aspnetcore/blob/main/src/Identity/Core/src/SecurityStampValidator.cs) for the underlying mechanism.
- CSRF checks, strong passwords, same-origin HttpOnly cookie sessions, and login throttling remain in place.
- Account and officer-content actions append audit entries. Account deletion preserves audit history. Administrative APIs expose no password hashes, reset tokens, or private SMTP settings.
- Development bootstrapping creates missing accounts only; it does not restore changed roles, confirmation, passwords, or status on restart.

Profile pages support personal name updates and password changes. Student preferences, export, deletion, and eligibility settings remain available. Administrator Settings displays the active security/email configuration and provides no browser editor for server secrets. Deployment-level security and mail settings are configured on the server.

## Database migrations

Added and applied to the configured PostgreSQL database:

- `20261103044145_RoleAccountSecurity`: `AspNetUsers.IsActive`, non-null, default true for existing accounts.
- `20261103044219_InquiryConcurrency`: records the inquiry concurrency metadata in EF's migration model; no additional SQL column is required.

The updated model snapshot and migration designers are included. `docs/role-account-security.sql` is an idempotent upgrade script from the existing BackendOnlyRowSecurity migration. For another environment:

```powershell
dotnet ef database update --project backend/src/ScholarHub.Infrastructure --startup-project backend/src/ScholarHub.Api --configuration Release
```

Migrations were also applied from scratch to a disposable local PostgreSQL database by the integration test. That test explicitly refuses remote database hosts and drops only its randomly named test database after completion.

## Verification

- Frontend production build and ESLint: passed.
- Frontend: 48 tests passed, including role redirects/navigation, account action requests, student question submission, and existing scholarship/checklist/auth behavior.
- Backend: 33 tests passed (9 domain, 8 application, 16 API). The API integration test uses real ASP.NET Core Identity cookies, antiforgery tokens, EF migrations, and local PostgreSQL.
- Integration coverage: anonymous 401; student/officer/admin 403 boundaries; CSRF rejection; invalid role rejection; self-action rejection; deactivation/reactivation; locking/unlocking; session revocation after role changes; invitation role safety; student inquiry/response and duplicate-answer conflict; publishing lifecycle and draft deletion; announcement CRUD; audit retention; last-administrator self-deletion protection; simultaneous administrator demotion race.
- Browser checks for the latest UI: persisted catalog deadlines, eligibility filtering, nearest-deadline ordering, topbar navigation, nonblocking checklist saves, a preselected compose modal, square inquiry tables, mobile containment, officer response, and student thread navigation. Browser private API writes use controlled test responses; real persistence and authorization are verified by PostgreSQL integration tests.
- Live development API after restart: health 200, scholarship read returns 34 records, anonymous administrator access 401.
- EF model check: no pending model changes.
- Design detector: only its generic Inter-font warning; Inter is explicitly requested and retained.

Browser workflow: `npx --yes --package @playwright/cli playwright-cli open http://localhost:5173`, then `npx --yes --package @playwright/cli playwright-cli run-code --filename scripts/check-role-workspaces.js`. This is an automated test harness, not an application demo. It reads the live public catalog and stubs authentication/private writes to avoid changing real accounts. Screenshots are saved under `output/playwright/`.

For integration tests, local PostgreSQL credentials are read from the existing private `.env` LOCAL_DB fields while forcing the Local provider. Alternatively set `SCHOLARHUB_TEST_POSTGRES` to a localhost PostgreSQL connection with database-creation permission. All credential values remain private. Run `dotnet test backend/ScholarHub.slnx -c Release` and `npm --prefix frontend test`.

## Unverified and operational limits

- Real SMTP invitation delivery, mailbox reception, and production HTTPS/reverse-proxy deployment were not tested. Tests use a fake email sender. Real officer creation requires configured email delivery and a secure public URL; if sending fails after account creation, the response explains password-reset recovery.
- Server configuration values in Administrator Settings are read-only. Password and personal information are editable in Profile; appearance is controlled by the theme button.
- Anthropic Mono is used when licensed and locally installed; IBM Plex Mono remains the bundled font-stack fallback.
- This implementation has automated security checks, not an independent penetration test or production certification.

All modified and new source remains in the existing project. The accompanying source ZIP excludes `.env`, credentials, node_modules, build outputs, and private runtime state. Copy `.env.example` and configure private values before running the ZIP in a new directory.
