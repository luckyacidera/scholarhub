# Scholarship announcement threads

Updated November 3, 2026 (Asia/Singapore).

## Live behavior

Open `/announcements` in the real application. The left pane lists scholarship channels from PostgreSQL; selecting a channel opens its shared announcement history on the right. Published general notices retain a separate General announcements channel when present.

The thread header contains the scholarship name, application opening date and deadline, plus its search control. Unknown dates remain Not confirmed. Notice details, What to confirm, Suggested next steps, simulated disclaimers, verification blocks and redundant provider details have been removed from the reader. The message body comes from the published announcement's database content, falling back to its summary when necessary.

Messages appear chronologically, with provider attribution, publication time, a source link, and an account-specific Like/Unlike control with a shared count. The message pane scrolls independently. It starts at the latest announcements, loads earlier pages without losing the reading position, and keeps readers in place when they are reviewing history. Updates refresh every 30 seconds and on return to the page. There is no student message composer; publishing remains an OSAS function.

Search inside a thread queries that scholarship's complete published history on the server. The left search finds scholarships or matching announcements. Both searches are debounced, cancellable, and limited to 100 characters. Channel and message lists load in pages of 20, with loading, retry and empty states. Direct links support `/announcements?selected={scholarshipId}`, including channels beyond the first list page. Scholarship details now link to their announcement thread.

## Database and authorization

Applied migration: `20261103053126_AnnouncementThreadsAndLikes`.

- `AnnouncementLikes` has a composite `(AnnouncementId, UserId)` primary key: one account cannot inflate the like count with repeated requests.
- Announcement and user foreign keys cascade deletion to their reactions.
- Thread history has a `(ScholarshipId, PublishedAtUtc, Id)` index for stable paging.
- Row-level security is enabled on the new table, following the project's backend-owned database access model.
- Shared read APIs exclude simulated and unpublished notices, and notices linked to unavailable scholarships.
- `PUT /api/announcements/{id}/like` requires an active authenticated Identity session, CSRF validation, and the reaction rate limit. It stores the requested state idempotently and returns the current count and account state.
- Other accounts can read the same published messages and shared counts, but cannot see user identifiers behind reactions. Anonymous reads return `likedByMe=false`.
- Account-specific reaction caches are separated by user ID and cleared at sign-out. Optimistic failures roll back only the affected announcement.

Read endpoints:

- `GET /api/announcement-threads`
- `GET /api/announcement-threads/{scholarshipId}`
- `GET /api/announcement-threads/{scholarshipId}/messages`

General notices use `general` as the channel ID. Existing announcement publishing/editing/deletion routes are preserved.

## Verification

- Frontend production build, ESLint, and 48 tests passed.
- Backend: 33 tests passed, including PostgreSQL migrations, shared message reads, thread/search isolation, 20-item channel pagination with general notices, message history pages, authentication, repeated-like idempotency, shared counts across two accounts, unlike behavior, anonymous state, and exclusion of simulated/unpublished notices.
- Frontend tests cover chronological order, minimal header, absence of the removed sections, search, persisted reaction display, and isolated rollback of failed reactions.
- Browser checks passed at desktop and 390px mobile: actual database channels and empty state, independently scrollable history, latest-message positioning, like state after reload, search across history, loading earlier messages without jumping, channel paging, back navigation, and no horizontal overflow or clipped message-pane bottom.
- Live API health is 200; EF reports no pending model changes.

The configured live database currently has 34 scholarship channels and **zero published announcements**. Empty threads are therefore expected until an OSAS officer publishes an update. No simulated messages were inserted into it. The populated-feed screenshots and reaction interactions use fixtures confined to the automated test browser; actual persistence and permissions were tested against real Identity and PostgreSQL in a disposable local database.

Browser workflow: run Playwright CLI with `scripts/check-announcement-threads.js`. Screenshots: `announcements-database-empty.png`, `announcement-thread-desktop.png`, and `announcement-thread-mobile.png` under `output/playwright/`. The database upgrade SQL in `role-account-security.sql` includes this migration. Real production deployment remains unverified.
