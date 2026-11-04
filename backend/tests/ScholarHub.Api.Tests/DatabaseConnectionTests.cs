using Microsoft.Extensions.Configuration;
using Npgsql;
using ScholarHub.Infrastructure;
using Xunit;

namespace ScholarHub.Api.Tests;

public sealed class DatabaseConnectionTests
{
    private static IConfiguration Settings(Dictionary<string, string?> values) =>
        new ConfigurationBuilder().AddInMemoryCollection(values).Build();

    [Fact]
    public void SupabaseUsesVerifiedTlsAndPreservesPasswordPunctuation()
    {
        var connection = new NpgsqlConnectionStringBuilder(DatabaseConnection.Resolve(Settings(new() {
            ["DATABASE_PROVIDER"] = "Supabase", ["SUPABASE_DB_HOST"] = "aws-0-test.pooler.supabase.com",
            ["SUPABASE_DB_USER"] = "postgres.project", ["SUPABASE_DB_PASSWORD"] = "a;quote\"=secret",
        })));
        Assert.Equal(SslMode.VerifyFull, connection.SslMode);
        Assert.Equal(5432, connection.Port);
        Assert.Equal("postgres", connection.Database);
        Assert.Equal("a;quote\"=secret", connection.Password);
        Assert.Equal(10, connection.MaxPoolSize);
    }

    [Fact]
    public void MissingSupabaseCredentialsNeverFallBackToLocalDatabase()
    {
        var error = Assert.Throws<InvalidOperationException>(() => DatabaseConnection.Resolve(Settings(new() {
            ["DATABASE_PROVIDER"] = "Supabase", ["SUPABASE_DB_HOST"] = "YOUR_SESSION_POOLER_HOST",
            ["LOCAL_DB_PASSWORD"] = "local-secret",
        })));
        Assert.Contains("SUPABASE_DB_HOST", error.Message);
        Assert.DoesNotContain("local-secret", error.Message);
    }

    [Fact]
    public void ExplicitConnectionStringOverridesProviderFields()
    {
        Assert.Equal("Host=test;Database=design", DatabaseConnection.Resolve(Settings(new() {
            ["ConnectionStrings:Postgres"] = "Host=test;Database=design", ["DATABASE_PROVIDER"] = "Supabase",
        })));
    }

    [Fact]
    public void TransactionPoolerIsRejectedForMigrations()
    {
        Assert.Throws<InvalidOperationException>(() => DatabaseConnection.Resolve(Settings(new() {
            ["DATABASE_PROVIDER"] = "Supabase", ["SUPABASE_DB_HOST"] = "pooler.supabase.com",
            ["SUPABASE_DB_USER"] = "postgres.project", ["SUPABASE_DB_PASSWORD"] = "secret", ["SUPABASE_DB_PORT"] = "6543",
        })));
    }

    [Fact]
    public void MissingCertificateFileProducesAnActionableError()
    {
        var error = Assert.Throws<InvalidOperationException>(() => DatabaseConnection.Resolve(Settings(new() {
            ["DATABASE_PROVIDER"] = "Supabase", ["SUPABASE_DB_HOST"] = "pooler.supabase.com",
            ["SUPABASE_DB_USER"] = "postgres.project", ["SUPABASE_DB_PASSWORD"] = "secret",
            ["SUPABASE_DB_ROOT_CERT"] = "missing-supabase-ca.crt",
        })));
        Assert.Contains("SUPABASE_DB_ROOT_CERT", error.Message);
        Assert.DoesNotContain("secret", error.Message);
    }
}
