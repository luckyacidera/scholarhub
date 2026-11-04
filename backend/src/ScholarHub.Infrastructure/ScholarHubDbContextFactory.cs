using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;

namespace ScholarHub.Infrastructure;

/// <summary>
/// Enables EF CLI migrations without running web host startup or contacting Gmail.
/// The Windows launcher supplies ConnectionStrings__Postgres for the current mode.
/// </summary>
public sealed class ScholarHubDbContextFactory : IDesignTimeDbContextFactory<ScholarHubDbContext>
{
    public ScholarHubDbContext CreateDbContext(string[] args)
    {
        var root = DatabaseConnection.FindRoot(Directory.GetCurrentDirectory());
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(root is null ? [] : DatabaseConnection.ReadEnv(Path.Combine(root, ".env")))
            .AddEnvironmentVariables().Build();
        var connection = DatabaseConnection.Resolve(configuration);

        var options = new DbContextOptionsBuilder<ScholarHubDbContext>()
            .UseNpgsql(connection)
            .Options;
        return new ScholarHubDbContext(options);
    }
}
