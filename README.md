# ScholarHub

React + TypeScript client and .NET 10 API with PostgreSQL.

- `client/`: application UI, assets, and frontend tests.
- `server/`: API, domain, infrastructure, database migrations, and backend tests.
- `scripts/`: local startup, migration, and release helpers.

## Local development

Install .NET 10 SDK, Node.js 22.12+ and PostgreSQL (or Docker Desktop).
Copy `.env.example` to `.env` and configure database and email credentials.
On Windows, run `RUN_WITHOUT_DOCKER.bat` for the guided local setup.

To run manually, configure PostgreSQL and then run from the repository root:

```sh
dotnet tool restore
dotnet restore server/ScholarHub.slnx
dotnet ef database update --project server/src/ScholarHub.Infrastructure --startup-project server/src/ScholarHub.Api
dotnet run --project server/src/ScholarHub.Api --urls http://localhost:5050
```

In another terminal:

```sh
cd client
npm ci
npm run dev
```

Open http://localhost:5173. Vite proxies API requests to port 5050.
To use the optional Docker database, set `POSTGRES_PASSWORD` in `.env`, run
`docker compose up -d`, and configure the application database connection to
use port 55432 (or your `DOCKER_POSTGRES_PORT`).

## Validation

```sh
npm --prefix client run build
npm --prefix client test
dotnet test server/ScholarHub.slnx
```

## Deployment

`Dockerfile` builds the client and serves it through the API. `render.yaml`
contains the Render deployment configuration. Supply credentials through
local configuration or deployment secrets; never commit `.env` files.
Keep EF migrations in source control and apply reviewed migrations during deployment.
