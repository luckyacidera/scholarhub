# Persisted scholarships, fast checklists, and inquiry threads

Updated November 3, 2026 (Asia/Singapore).

This describes the earlier four-record catalog update. The catalog now contains 34 records; see [the subsequent expansion and infinite-scroll update](infinite-scholarships.md). New entries retain unknown deadlines where an intake date is unconfirmed.

## Shipped behavior

- Removed the standalone preview, its mock transport, and generated frontend deadlines. The application uses its existing Identity session and PostgreSQL APIs.
- Retained the four provider-based scholarship records and persisted deadlines for every record. The public catalog confirms `isSample=false` for each.
- TES, TDP, and ODSP now have campus document-preparation cutoffs of November 6, 13, and 20, 2026 respectively. These are seeded campus planning dates; detail notes explicitly distinguish them from providers' official application windows. The existing published DOST registration closing date of September 17, 2026 is preserved.
- Eligibility filtering still uses the student's saved profile. Known mismatches stay hidden by default and can be included using the existing filter. Among visible results, nearest upcoming deadlines come first; closed intakes go last. Both the database query and frontend follow this order.
- About this program and How to apply are the first content sections in the details panel. Removed the panel's Check eligibility / View eligibility profile button while preserving the saved profile and eligibility checklist.
- Replaced role sidebars with responsive topbars without changing the role-specific permissions.

## Checklist saves

Checking eligibility criteria and documents updates the UI and card counters immediately. Checkboxes remain enabled while saving. Rapid changes are coalesced for 150 milliseconds and sent using `PATCH /api/requirements/{scholarshipId}` with an `items` dictionary. Changes made during an active request form the next batch, preserving the latest state of repeated toggles.

The backend validates the published scholarship and every allowed checklist key. Tracking creation and checklist progress are written together with PostgreSQL upserts in one transaction. Existing tracking stages are preserved. A failed batch rolls back its affected keys only, leaves other checkboxes usable, and offers Retry changes. Leaving the selected scholarship flushes any queued edits.

## Questions and inquiries

Student Questions and Officer Inquiries now show square, straight-line tables with Inquiry ID, Date, Scholarship, Status, and a kebab action menu. The inquiry ID and row open a dedicated conversation page:

- Student: `/app/questions/{id}`.
- Officer: `/osas/questions/{id}`.

Clicking Ask the scholarship office in a scholarship opens `/app/questions?compose=1&scholarshipId={id}` and displays a native modal with the program preselected after options load. New inquiry opens the same modal from Questions. Submitting navigates to the created thread. The thread shows the student's original question and the office's response; an officer can answer an open inquiry from the thread. Notifications link directly to the inquiry.

Student detail APIs require both the inquiry ID and the authenticated owner's ID. Another student's inquiry returns 404; officer thread access still requires the OsasOnly policy. Scholarship names are included directly in inquiry list/detail responses, including archived program names.

## Database and verification

`20261103050253_PersistScholarshipIntakeDeadlines` was applied to the configured PostgreSQL database. It fills only missing deadlines on the named catalog programs, preserving existing provider/officer dates, and removes sample announcements. Seeding no longer creates sample announcements or guides. The upgrade SQL in `role-account-security.sql` includes this migration.

Verified:

- Frontend production build, ESLint, and 43 tests.
- Backend 33 tests, including real PostgreSQL batch progress persistence, automatic tracking, invalid-item rejection, inquiry ownership, officer access, and all previous role/account safeguards.
- Browser flow: database catalog reads, eligibility filtering, deadline order, content section order, absence of panel eligibility button/sidebar, rapid checks during a slow request, preselected modal, submission-to-thread, table columns/kebab, office response and student thread display.
- Mobile: 390px viewport retains topbar navigation and contains the wide table's horizontal scrolling.
- Live API health is 200; all four catalog records have persisted deadlines; EF reports no pending model changes.

The browser harness uses controlled authentication and private-write responses to avoid writing test inquiries into real accounts. Backend integration tests exercise the actual database and Identity pipeline in a disposable local database. Real SMTP delivery and production deployment remain unverified. The planning dates above are not independently verified provider deadlines.
