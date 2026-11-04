using System.Security.Claims;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using ScholarHub.Application.Eligibility;
using ScholarHub.Infrastructure;

internal sealed record SaveEligibilityProfile(EligibilityWizardInput Answers, bool SaveConsent);

internal static class StudentEligibilityEndpoints
{
    public static void MapStudentEligibility(this RouteGroupBuilder api)
    {
        var group = api.MapGroup("/profile/eligibility").RequireAuthorization("StudentOnly").RequireRateLimiting("eligibility");
        group.MapGet("", async (ClaimsPrincipal user, ScholarHubDbContext db, EligibilityWizardHandler handler,
            IHostEnvironment environment, CancellationToken ct) =>
        {
            var id = user.FindFirstValue(ClaimTypes.NameIdentifier)!;
            var profile = await db.Profiles.AsNoTracking().SingleOrDefaultAsync(p => p.UserId == id, ct);
            var answers = profile?.EligibilityAnswersJson is { } json ? JsonSerializer.Deserialize<EligibilityWizardInput>(json) : null;
            return Results.Ok(new { answers, savedAt = profile?.EligibilityUpdatedAtUtc,
                screening = answers is null ? null : await handler.Handle(answers, environment.IsDevelopment(), ct) });
        });
        group.MapPut("", async (SaveEligibilityProfile input, ClaimsPrincipal user, ScholarHubDbContext db,
            EligibilityWizardHandler handler, IHostEnvironment environment, CancellationToken ct) =>
        {
            if (input.Answers is null || !input.SaveConsent || !EligibilityScreening.IsValid(input.Answers))
                return Results.ValidationProblem(new Dictionary<string, string[]> { ["profile"] = ["Review your answers and consent to save your screening profile."] });
            var id = user.FindFirstValue(ClaimTypes.NameIdentifier)!;
            var profile = await db.Profiles.SingleOrDefaultAsync(p => p.UserId == id, ct);
            if (profile is null) { profile = new ScholarHub.Domain.StudentProfile { UserId = id }; db.Profiles.Add(profile); }
            profile.EligibilityAnswersJson = JsonSerializer.Serialize(input.Answers);
            profile.EligibilityUpdatedAtUtc = DateTimeOffset.UtcNow;
            await db.SaveChangesAsync(ct);
            return Results.Ok(new { answers = input.Answers, savedAt = profile.EligibilityUpdatedAtUtc,
                screening = await handler.Handle(input.Answers, environment.IsDevelopment(), ct) });
        });
    }
}
