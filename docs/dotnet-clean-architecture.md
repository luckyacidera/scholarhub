# Skill: .NET 10 Clean Architecture Back End

## Solution layout
```
src/
  ScholarHub.Domain/           # entities, value objects, domain events, enums, invariants. No dependencies.
  ScholarHub.Application/      # use cases (commands/queries), DTOs, validators, interfaces (ports), Result type
  ScholarHub.Infrastructure/   # EF Core, Identity, email, background jobs, external services
  ScholarHub.Api/              # minimal API endpoints, auth, OpenAPI, ProblemDetails, composition root
tests/
  ScholarHub.Domain.Tests/
  ScholarHub.Application.Tests/
  ScholarHub.Api.IntegrationTests/   # WebApplicationFactory + Testcontainers (PostgreSQL or SQL Server)
```
Dependency rule: `Api → Application → Domain`; `Infrastructure → Application`; Domain depends on nothing. Application defines interfaces; Infrastructure implements them.

## Stack choices
- .NET 10, C# 14, nullable enabled, `TreatWarningsAsErrors`
- Minimal APIs grouped by feature (`MapGroup`), endpoint classes per feature
- Built-in OpenAPI (`Microsoft.AspNetCore.OpenApi`) to feed the TypeScript client generator
- EF Core 10, code-first migrations, `IEntityTypeConfiguration<T>` per entity, no lazy loading
- ASP.NET Core Identity + JWT or cookie auth; policy-based authorization from roles `Student`, `Osas`, `Admin`
- Validation: FluentValidation in Application, wired via a pipeline/endpoint filter
- Use cases: plain handler classes (`ICommandHandler<TCommand,TResult>`) or a source-generated mediator. Avoid reflection-heavy, license-sensitive libraries without checking current terms.
- Errors: `Result<T>` for expected failures, exceptions only for the unexpected; map to RFC 9457 `ProblemDetails` in one place
- Logging: Serilog or built-in `ILogger` with structured logs; OpenTelemetry for traces/metrics
- Background work: `BackgroundService` or Hangfire/Quartz for deadline reminder emails
- Caching: `HybridCache` for read-heavy directory queries

## Domain model (from ScholarHub scope)
Entities: `Scholarship`, `ScholarshipProvider`, `EligibilityCriterion`, `Requirement`, `Announcement`, `SavedScholarship`, `StudentProfile`, `RequirementProgress`, `NotificationPreference`, `AuditLogEntry`, `User`.
Key invariants:
- A `Scholarship` can be **Published as Verified** only by an `Osas` user, only with an official source URL, and records `VerifiedBy`, `VerifiedAtUtc`, `LastUpdatedAtUtc`.
- Status lifecycle: `Draft → InReview → Published → Archived`. Transitions are domain methods, not setters.
- Deadlines stored as UTC `DateTimeOffset`; display zone handled by the front end.
- Eligibility evaluation returns `PossibleMatch | PossibleMismatch(reasons[])`; the system never returns a final eligibility decision.
- Every change to scholarship data, role assignment, and account state writes an `AuditLogEntry`.

## Conventions
1. Feature folders in Application: `Scholarships/Commands/PublishScholarship`, `Scholarships/Queries/SearchScholarships`.
2. One handler per use case; handlers are thin orchestration over domain methods.
3. Entities protect invariants (private setters, factory methods). No anemic domain.
4. DTOs are records. Never expose EF entities from the API.
5. Queries use projections (`Select`) and `AsNoTracking`; paginate everything (`page`, `pageSize` with a max).
6. Endpoints: `GET /api/scholarships`, `GET /api/scholarships/{id}`, `POST /api/eligibility/check`, `PUT /api/saved/{scholarshipId}`, etc. Plural nouns, versioned if needed, consistent error shape.
7. Authorization on every endpoint explicitly (`RequireAuthorization("OsasOnly")` or `AllowAnonymous()` for public directory reads).
8. Cancellation tokens passed through all async calls.
9. Configuration via options pattern with validation on start (`ValidateOnStart`).
10. Student data: minimize collection, store consent timestamp and purpose, support deletion/export, never log PII.
11. Security: rate-limit auth and eligibility endpoints, CORS locked to the front-end origin, HTTPS/HSTS, secure headers, parameterized queries only (EF).
12. Tests: domain unit tests for invariants, handler tests with fakes, integration tests for endpoints and auth rules.

## Endpoint example
```csharp
public static class SearchScholarshipsEndpoint
{
    public static void Map(RouteGroupBuilder group) =>
        group.MapGet("/", async (
            [AsParameters] SearchScholarshipsQuery query,
            IQueryHandler<SearchScholarshipsQuery, PagedResult<ScholarshipListItem>> handler,
            CancellationToken ct) =>
        {
            var result = await handler.Handle(query, ct);
            return result.IsSuccess ? Results.Ok(result.Value) : result.ToProblem();
        })
        .AllowAnonymous()
        .WithName("SearchScholarships")
        .Produces<PagedResult<ScholarshipListItem>>();
}
```

## Contract with the front end
- The OpenAPI document is the single source of truth. Run `openapi-typescript` in CI to regenerate `src/lib/api/schema.d.ts`.
- Validation errors return `ValidationProblemDetails` with field keys matching form field names.

## Output requirements when generating back-end code
- Provide the project each file belongs to, namespaces, and full code.
- Mention required NuGet packages and `Program.cs` registrations.
- Include the validator and at least one test for each use case.
