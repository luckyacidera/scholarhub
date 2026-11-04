using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace ScholarHub.Infrastructure;

public static class SeedData
{
    public static async Task EnsureRoles(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var roles = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
        foreach (var role in new[] { "Student", "Osas", "Admin" })
            if (!await roles.RoleExistsAsync(role))
            {
                var created = await roles.CreateAsync(new IdentityRole(role));
                if (!created.Succeeded)
                    throw new InvalidOperationException("Unable to initialize account roles.");
            }
    }

    public static async Task EnsureCatalog(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ScholarHubDbContext>();
        // Serialize startup seeders; the unique program-code index is a second safeguard.
        await using var transaction=await db.Database.BeginTransactionAsync();
        await db.Database.ExecuteSqlRawAsync("SELECT pg_advisory_xact_lock(73482061104)");
        var existing=await db.Scholarships.AsNoTracking().Select(s=>new {s.ProgramCode,s.Name,s.ProviderKey}).ToListAsync();
        var codes=existing.Where(s=>s.ProgramCode is not null).Select(s=>s.ProgramCode!).ToHashSet(StringComparer.OrdinalIgnoreCase);
        static string Identity(string name,string provider) => provider.Trim().ToLowerInvariant()+":"+string.Concat(name.Where(char.IsLetterOrDigit)).ToLowerInvariant();
        var identities=existing.Select(s=>Identity(s.Name,s.ProviderKey)).ToHashSet(StringComparer.Ordinal);
        foreach(var scholarship in ScholarshipCatalog.Create()) {
            if(codes.Contains(scholarship.ProgramCode!)) {
                // Fill only missing, unverified catalog dates. Officer edits and verified records are preserved.
                await db.Scholarships.Where(s => s.ProgramCode == scholarship.ProgramCode && s.DeadlineAtUtc == null
                    && s.VerifiedAtUtc == null && s.Status == ScholarHub.Domain.PublicationStatus.Published)
                    .ExecuteUpdateAsync(update => update.SetProperty(s => s.DeadlineAtUtc, scholarship.DeadlineAtUtc)
                        .SetProperty(s => s.DeadlineNote, scholarship.DeadlineNote));
                continue;
            }
            if(!identities.Add(Identity(scholarship.Name,scholarship.ProviderKey))) continue;
            codes.Add(scholarship.ProgramCode!); db.Scholarships.Add(scholarship);
        }
        await db.SaveChangesAsync();
        await transaction.CommitAsync();
    }

    public static async Task Initialize(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<ScholarHubDbContext>();
        // The database schema is created/updated by EF Core migrations before seeding.
        await EnsureRoles(services);
        await BootstrapAccounts.Initialize(services);
    }
}
