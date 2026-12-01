# ScholarHub

![ScholarHub — Find scholarships faster, stay updated, and send inquiries.](assets/scholarhub-banner.png)

A scholarship portal for students, OSAS officers, and administrators.

## Functions

- Browse scholarships and check potential eligibility.
- Track scholarships, requirements, deadlines, and reminders.
- Read announcements and send scholarship inquiries.
- Manage accounts, scholarship records, announcements, and audit logs by role.
- Register, verify email, and recover accounts.

## Architecture

- **Client** (`client/`): React, TypeScript, Vite, and Tailwind CSS.
- **Server** (`server/`): .NET 10 API organized into API, Application, Domain, and Infrastructure layers.
- **Database**: PostgreSQL with Entity Framework Core migrations.
- **Communication**: HTTP API with Identity cookie authentication and SignalR updates.
