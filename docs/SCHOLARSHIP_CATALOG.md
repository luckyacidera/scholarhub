# Scholarship catalog and saved student matching

The catalog migration `20261102192428_StudentEligibilityAndCuratedCatalog` archives all prior listings once. Existing questions and historical progress remain attached to those records. Archived listings do not appear in browsing, tracked counts or student dashboard totals. Startup creates four catalog programs once by unique program code: ODSP, TDP, TES and DOST-SEI Undergraduate (2027). It does not overwrite subsequent officer edits.

Apply EF migrations before startup, as the Windows launcher does. `dotnet run` reads the local `.env` in Development; it does not run migrations. The database was backed up locally before this migration was applied.

## Sources reviewed on 3 November 2026

- ODSP: https://scholarship.owwa.gov.ph/ — annual assistance; salary ceiling and application dates require the current school-year memorandum. No nationwide November 2026 deadline was confirmed.
- TDP: https://www.unifast.gov.ph/assets/pdf/guidelines/revised-tdp-pr.pdf — MC 02 s. 2026 supersedes older guidance. The rule engine does not apply the older fixed income cutoff. Recurring national student aid has exclusions and one-time assistance exceptions.
- TES: https://www.unifast.gov.ph/assets/pdf/guidelines/revised-tes-pr-v2.pdf — MC 01 s. 2026; benefit categories and prioritization require official validation.
- DOST: https://ugs.science-scholarships.ph/pages/home.html and https://helpdesk.sei.dost.gov.ph/faqs — 2027 registration ended 17 September 2026; registered applicants could complete documents through 24 September 2026. Benefits reference: https://www.region5.dost.gov.ph/archives/797-dost-sei-opens-2027-s-t-undergraduate-scholarships-bicolano-youth-urged-to-apply-by-sept-17.

“Source checked” records this catalog review; it is separate from verification by an OSAS officer. Unknown deadlines remain null with a provider-specific explanation. Time remaining is derived from confirmed dates, never stored as a static day count.

## Private eligibility profile

Authenticated `GET /api/profile/eligibility` returns only the caller's saved answers, saved timestamp and fresh screening results. `PUT` validates answers and requires affirmative save consent plus the normal CSRF token. Answers are stored in `Profiles.EligibilityAnswersJson`, exported with the account profile, and removed by profile or account deletion. Raw answers are not logged. Reminder preferences remain separate.

The questionnaire prefills saved answers. Browse reuses the same endpoint and filters out known mismatches by default, with an option to show all programs. Each result contains checked conditions (`met`, `unmet`, `unknown`) and provider-only `selfCheck` conditions. “Meets checked criteria” means only that the saved answers pass the checks implemented; it does not assert provider approval, open applications, available funds or selection. Exact program recognition, OWWA intake restrictions, TES prioritization and documentary validation still require the provider.
