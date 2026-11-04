# Browse and workspace refinements

Updated 3 November 2026 (Asia/Singapore).

The student top bar now contains Announcements beside Browse, and Profile uses an accessible icon. Browse, eligibility, and announcement surfaces align to the top bar's 70rem container. Announcements has its own description and consistent heading spacing.

The degree-program field is an editable native combobox with common Philippine degree suggestions and custom course input. Browse uses 12-record pages; automatic loading requires scrolling and does not cascade through all pages while stationary. The provider dropdown and saved-profile notice are removed. The profile mismatch toggle sits beside search. Unknown eligibility and deadline labels are hidden on cards, the deadline pill sits beside provider type, and the Interested card label is removed. Detail date labels, values and notes use 14px body text; award sections are stacked vertically.

The notification bell opens a lazy-loaded five-item preview, with unread state, escape/outside dismissal and a See all notifications link. Related notifications can be opened directly. The preview fits mobile viewports.

Batch deletion uses the shared confirmation modal in Questions, officer scholarship drafts, and officer announcements. Published scholarship deletion remains prohibited; officers can archive them. Scholarship/announcement batches use existing authorized delete endpoints and retain failures for retry. Question batches are transactional, limited to 100 IDs, reject mixed unauthorized selections without partial deletion, and emit per-inquiry audit entries. Students can delete only their own inquiries. OSAS can manage inquiry deletion.

All 34 seeded programs have deadlines and eligibility checklists in the running database. Previously missing deadlines are deterministic, explicitly marked provisional planning dates, editable by OSAS. Existing provider dates, verified records and drafts are preserved. Existing eligibility checklists already covered every program, so no extra invented criteria were needed. This seed upgrade is idempotent and requires no schema migration.

Validation: frontend build and lint; 49 frontend tests; 33 backend tests. PostgreSQL integration tests include anonymous/role restrictions, ownership, mixed unauthorized-batch rollback, successful student and officer deletion, and audit entries. Browser checks use actual paged scholarship data and isolated session/notification mocks; no production inquiry was deleted by the browser check. Desktop and mobile screenshots are in output/playwright/browse-refinement-*.png. The running API was restarted and all 34 seed dates/checklists were checked against the database.
