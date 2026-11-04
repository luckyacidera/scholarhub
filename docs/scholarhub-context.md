# ScholarHub Product Context (condensed from the system description)

**What it is:** A centralized web platform where college students discover, evaluate, and monitor scholarships (TES, TDP, DOST-SEI, OWWA, CHED, and others) through verified listings, eligibility assessment, application guidance, and deadline notifications.

## Users and primary workflows
**Student / Scholar:** Discover → Check eligibility → Review requirements → Prepare documents → Apply via official channel → Monitor updates.
**Scholarship Officer (OSAS):** Receive notice → Verify official info → Enter details → Publish announcement → Update as needed.
**System Administrator:** Manage accounts → Assign permissions → Monitor system → Resolve issues → Maintain security.

## Student features
Dashboard (recommended, announcements, upcoming deadlines, saved) · Scholarship directory · Search and filtering (provider, course, year level, location, criteria, availability) · Eligibility checker · Scholarship matching · Scholarship details (benefits, qualifications, requirements, deadlines, procedures, official links) · Application guide · Requirements checklist · Saved scholarships · Announcements · Deadline email notifications (opt-in) · Renewal information.

## OSAS features
Dashboard · Scholarship management (create/edit/publish/archive) · Verification against official sources · Announcement management · Eligibility criteria management · Requirements management · Deadline management · Content review · Information monitoring (outdated listings) · Basic reports.

## Admin features
Dashboard · User management · Role-based access control · Account security · Audit logs · System configuration · Notification configuration · Backup/recovery · System monitoring.

## Five core features (MVP priority)
1. Verified Scholarship Directory (official source, verification indicator, last-updated date)
2. Eligibility Checker (short questionnaire; potential matches, explained mismatches, alternatives)
3. Step-by-step Application Guides (checklists, processing times, official links)
4. Centralized Announcement Feed (OSAS target: publish within 48 hours of receipt)
5. Smart Deadline Reminders (opt-in email; also notifies on significant changes)

## Future (not MVP)
Application progress tracking, renewal deadline tracking, calendar integration, SMS, analytics, integration with official application systems.

## Hard boundaries (must be reflected in UI copy and logic)
- The system does NOT approve applications, award scholarships, or determine final eligibility. Providers decide.
- Use "possible match", "possible mismatch", never "you are eligible".
- Always show the official source link on scholarship details.
- Protect student data; obtain consent (notifications, profile data used for matching); only authorized OSAS personnel can mark listings as verified.
- Audit log all changes to scholarship info, user access, and admin actions.

## Suggested route map
```
/                         public landing (minimal: what it is, search box, link to directory)
/scholarships             directory with filters
/scholarships/:id         details (benefits, eligibility, requirements, deadlines, guide, source)
/eligibility              checker
/announcements            feed
/app                      student dashboard
/app/saved                saved scholarships
/app/checklist/:id        requirements checklist
/app/settings             profile, notifications, consent
/osas                     OSAS dashboard
/osas/scholarships        manage, /new, /:id/edit
/osas/announcements       manage
/osas/review              content review queue
/admin                    admin dashboard
/admin/users              user and role management
/admin/audit              audit logs
```

## Tone of voice
Plain, calm, precise, sentence case. Student-friendly but not chatty. Examples:
- Good: "Deadline 15 Mar 2027 · in 12 days", "Possible match. You meet 4 of 5 published criteria.", "Not enough information. Add your year level to continue."
- Bad: "You're crushing it! 🎉", "Unlock your dream scholarship today!"
