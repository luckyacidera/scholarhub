using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace ScholarHub.Infrastructure;

public static class BootstrapAccounts
{
    public static async Task Initialize(IServiceProvider services)
    {
        using var scope = services.CreateScope();
        if (!scope.ServiceProvider.GetRequiredService<IHostEnvironment>().IsDevelopment()) return;
        var config = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var users = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
        foreach (var role in new[] { "Admin", "Osas" })
        {
            var email = config[$"Bootstrap:{role}Email"]?.Trim();
            var password = config[$"Bootstrap:{role}Password"];
            if (string.IsNullOrWhiteSpace(email) && string.IsNullOrWhiteSpace(password)) continue;
            if (string.IsNullOrWhiteSpace(email) || string.IsNullOrWhiteSpace(password))
                throw new InvalidOperationException($"Set both Bootstrap:{role}Email and Bootstrap:{role}Password.");

            // Bootstrap only missing accounts. Role changes, deactivation, and passwords of
            // existing accounts are owned by administration and must survive an API restart.
            if (await users.FindByEmailAsync(email) is not null) continue;
            var account = new AppUser { UserName = email, Email = email, EmailConfirmed = true,
                FirstName = "ScholarHub", LastName = role == "Admin" ? "Administrator" : "OSAS Officer" };
            EnsureSuccess(await users.CreateAsync(account, password), role, "create account");
            EnsureSuccess(await users.AddToRoleAsync(account, role), role, "assign role");
        }
    }

    private static void EnsureSuccess(IdentityResult result, string role, string action)
    {
        if (!result.Succeeded)
            throw new InvalidOperationException($"Could not {action} for bootstrap {role}: " +
                string.Join("; ", result.Errors.Select(error => error.Description)));
    }
}
