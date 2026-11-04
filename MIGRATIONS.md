# ScholarHub EF Core migrations (Windows local development)

The application uses .NET 10 / EF Core 10 and PostgreSQL. Migration code is generated in `backend/src/ScholarHub.Infrastructure/Migrations/` and must be retained and committed to source control.

## First run on a fresh database

Double-click either `RUN_WITH_DOCKER.bat` or `RUN_WITHOUT_DOCKER.bat`.

- The launcher connects to PostgreSQL and inspects whether tables already exist.
- On a **new empty database**, if no migration files exist, it scaffolds `InitialCreate` once and applies it with `dotnet ef database update`.
- On subsequent launches it checks for pending model changes and applies all existing migrations. It does not create new migrations automatically.
- Startup stops if a migration fails.

The generated first migration is a development convenience. Review the migration and commit the generated code after its creation. Production releases must apply reviewed migrations separately, with backups.

## When you modify entities or DbContext

Double-click `ADD_MIGRATION.bat`, enter a unique name such as `AddRenewalFields`, and review the new files before running either normal launcher. The script does **not** execute migrations against a database. The next startup will apply the reviewed migration.

Manual equivalents from the repository root (with `ConnectionStrings__Postgres` set):

```powershell
dotnet tool restore
dotnet ef migrations add AddRenewalFields --project backend/src/ScholarHub.Infrastructure --startup-project backend/src/ScholarHub.Api --context ScholarHubDbContext --output-dir Migrations
dotnet ef database update --project backend/src/ScholarHub.Infrastructure --startup-project backend/src/ScholarHub.Api --context ScholarHubDbContext
```

## Existing databases from older ScholarHub releases

Older project versions used `Database.EnsureCreated()`. These databases may have tables but no `__EFMigrationsHistory`. **Do not run an initial migration against such a populated database.** The new launcher detects this scenario and stops without dropping or modifying tables. Back up any data and plan a migration/baseline procedure with a developer. For *disposable test data only*, use a separately created fresh empty database; do not delete a database containing student records.

## Troubleshooting

- Connection timeout on port `5433` means PostgreSQL connectivity must be fixed first. For a default local install, verify `LOCAL_DB_HOST=127.0.0.1` and `LOCAL_DB_PORT=5432` in `.env`, and verify the Windows PostgreSQL service is running.
- If `dotnet ef` is missing, the launchers run `dotnet tool restore` using the repository's local manifest pinned to EF 10.0.14.
- If model changes have not been represented by a migration, the launcher stops and directs you to `ADD_MIGRATION.bat`.
- To see the schema changes in SQL before applying, use `dotnet ef migrations script --idempotent` after restoring the tool and setting the connection-string environment variable.
