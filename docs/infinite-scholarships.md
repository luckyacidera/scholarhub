# Expanded catalog and infinite scholarship browsing

Updated November 3, 2026 (Asia/Singapore).

## Catalog

The live database contains 34 published scholarship programs: the original four plus exactly 30 additional, distinct entries. Live checks confirmed 34 unique program codes and 34 unique names. The additions cover CHED/DA/PCA, DOST, OWWA, foundations, university merit and financial-aid programs, technical-vocational training, and graduate study.

The data is maintained in `backend/src/ScholarHub.Infrastructure/Data/philippine-scholarships.json`, embedded into the Infrastructure assembly and mapped by `ExpandedScholarshipCatalog`. Each record includes an official HTTPS source, description, eligibility conditions to confirm, document-preparation guidance, benefits, application steps and source-check date. Source links and qualifications are documented in [expanded-scholarship-sources.md](expanded-scholarship-sources.md).

Source checks do not imply officer verification or an open intake. Some provider pages concern earlier cycles or reject automated access. These records avoid unsupported numerical claims and explicitly require confirmation of current intake rules. Unknown deadlines are null; the GBF record retains the published May 30, 2026 cutoff. The original campus-planning cutoffs and published DOST deadline are preserved.

Seeding is additive: it skips existing program codes or normalized name/provider identities and does not overwrite officer edits or restore archived programs. Startup seeding is serialized using a PostgreSQL advisory transaction lock; the existing unique program-code index supplies an additional safeguard. The application has been restarted and the new records are persisted. No schema migration is required.

## Infinite scrolling

- Fetches 12 records per request through the existing paginated API.
- An IntersectionObserver prefetches within 400px of the end of the list. There is no page-scroll handler for data fetching.
- Ref and query guards prevent concurrent duplicate next-page requests. Requests use `cancelRefetch: false` and obsolete searches pass an AbortSignal through the API client.
- Search is debounced by 250ms. Search/provider query keys isolate their page caches, and page data is cached for one minute.
- Overlapping page records are deduplicated by scholarship ID. SQL ordering ends with the primary key for stable pagination.
- Loading indicator, a keyboard-accessible Load more fallback, page-error retry, and end-of-results feedback are included. Failed later pages retain all loaded cards.
- Eligibility filtering remains active across loaded pages. If early pages contain only excluded records, the sentinel continues loading until matching records or the end of the catalog.
- Direct links retrieve the selected scholarship separately when it is not yet in a loaded page.
- Appending cards preserves the existing detail panel and scroll position. Removing equal-fraction grid rows prevents later cards from resizing earlier rows.
- Untracked cards no longer make individual checklist requests; selected details and tracked cards retain their progress data.
- Provider filters and the officer editor now support Universities and Foundations.

## Verification

- Frontend production build, ESLint, and all 46 tests passed.
- Backend: all 33 tests passed, including two repeat seed runs, 34 distinct entries, 12/12/10 non-overlapping pages, provider filtering, and the existing role/inquiry/account protections.
- Hook tests cover duplicate fetch guards, overlapping-record deduplication, retained data after a next-page failure, manual retry, search reset and cancellation signals.
- Browser checks used real public catalog responses with controlled authentication/private responses: automatic 12-to-24-to-34 loading; a visible slow-loading indicator; one concurrent page-two request; page-three failure/retry without losing 24 cards; unique cards; bounded checklist reads; a direct link to an unloaded record; foundation filter; debounced Mapúa search; and eligibility matches found only on the final page.
- Mobile check at 390px: no document overflow. Screenshots: `output/playwright/infinite-scholarships-desktop.png` and `output/playwright/infinite-scholarships-mobile.png`.

Re-run the browser workflow using Playwright CLI with `scripts/check-infinite-scholarships.js`. These checks do not certify provider intake availability, SMTP delivery, production deployment, or external page content remaining unchanged after the source-check date.
