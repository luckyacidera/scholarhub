# Run ScholarHub locally with Supabase

React runs at http://localhost:5173 and the .NET API at http://localhost:5050. PostgreSQL is hosted by Supabase. Existing ASP.NET Identity, Gmail verification and staff roles remain in use; Supabase Auth and browser API keys are not required.

## 1. Prerequisites

Install .NET 10 SDK and Node.js 22.12 or newer. Create a Supabase project. You do not need Docker, a local PostgreSQL service or psql for Supabase mode.

## 2. Fill in the private root `.env`

In Supabase Dashboard, click **Connect → Session pooler**. Copy the host, user and database name exactly. Use your **database password**, not an anon, publishable or service-role API key.

```dotenv
DATABASE_PROVIDER=Supabase
SUPABASE_DB_HOST=YOUR_SESSION_POOLER_HOST
SUPABASE_DB_PORT=5432
SUPABASE_DB_NAME=postgres
SUPABASE_DB_USER=postgres.YOUR_PROJECT_REF
SUPABASE_DB_PASSWORD=REPLACE_WITH_SUPABASE_DATABASE_PASSWORD
SUPABASE_DB_ROOT_CERT=.config/supabase-ca.crt
```

The host is usually an `aws-…pooler.supabase.com` address, and the user includes your project reference. Session mode works with IPv4 and supports EF migrations. Use port 5432, rather than transaction mode on 6543. TLS certificate and hostname validation are enabled. The public Supabase root CA is bundled at `.config/supabase-ca.crt`. Set `SUPABASE_DB_ROOT_CERT` to that relative path, or to the certificate downloaded from Supabase Database Settings → SSL Configuration. Relative paths resolve from the project root. A missing or incorrect CA causes certificate validation to fail; verification remains enabled.

Alternatively, an Npgsql-format `ConnectionStrings__Postgres=Host=…;Port=5432;Database=postgres;Username=…;Password=…;SSL Mode=VerifyFull` overrides the provider fields. Do not put database credentials into any frontend `VITE_` variable.

Keep the existing Gmail settings and separate `Bootstrap__AdminEmail` / `Bootstrap__AdminPassword` and `Bootstrap__OsasEmail` / `Bootstrap__OsasPassword` entries in `.env`. Bootstrap creates the configured local development staff accounts in the selected database. It does not copy other local accounts or records into Supabase.

## 3. Launch

Double-click **RUN_WITHOUT_DOCKER.bat**. It reads `.env`, builds the API, checks the remote application schema, applies the committed EF migrations, installs frontend dependencies and starts both local servers. It does not start or create a local PostgreSQL database in Supabase mode. A fresh Supabase database receives the four curated scholarship programs on API startup.

## 4. Use VS Code terminals

For the first run after configuring Supabase, apply migrations from the project root:

```powershell
dotnet tool restore
dotnet ef database update --project backend/src/ScholarHub.Infrastructure --startup-project backend/src/ScholarHub.Api
```

The EF factory reads the root `.env` automatically. Then run the backend and frontend in separate terminals:

```powershell
cd backend/src/ScholarHub.Api
dotnet run
```

```powershell
cd frontend
npm install --no-audit --no-fund
npm run dev
```

Stop either server with Ctrl+C. Stop existing servers before running the BAT launcher again.

## Database access

React talks to the local .NET API; only that API connects to PostgreSQL. A committed migration enables row-level security on ScholarHub tables without browser-role policies. The backend uses the database-owner connection; anon/authenticated Supabase API roles cannot directly read the app's private tables. Do not disable this protection to connect the React frontend directly.

The prior local database is retained. Existing student data needs an explicit separate transfer if you want it in Supabase. Do not point the launcher at an unrelated existing database containing conflicting ScholarHub table names.

## Switch back to local PostgreSQL

Set `DATABASE_PROVIDER=Local` and retain the existing `LOCAL_DB_HOST`, `LOCAL_DB_PORT`, `LOCAL_DB_NAME`, `LOCAL_DB_USER` and `LOCAL_DB_PASSWORD` values. The same launcher then checks the installed PostgreSQL service and local database. Remove any explicit `ConnectionStrings__Postgres` override first if you want provider selection to take effect.
