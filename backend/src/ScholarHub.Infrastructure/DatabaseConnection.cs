using Microsoft.Extensions.Configuration;
using Npgsql;

namespace ScholarHub.Infrastructure;

public static class DatabaseConnection
{
    public static Dictionary<string, string?> ReadEnv(string path)
    {
        var values = new Dictionary<string, string?>(StringComparer.OrdinalIgnoreCase);
        if (!File.Exists(path)) return values;
        foreach (var line in File.ReadLines(path))
        {
            var text = line.Trim();
            if (text.Length == 0 || text.StartsWith('#')) continue;
            var separator = text.IndexOf('=');
            if (separator <= 0) continue;
            var value = text[(separator + 1)..].Trim();
            if (value.Length >= 2 && ((value[0] == '"' && value[^1] == '"') || (value[0] == '\'' && value[^1] == '\''))) value = value[1..^1];
            values[text[..separator].Trim().Replace("__", ":")] = value;
        }
        return values;
    }

    public static string? FindRoot(string directory)
    {
        for (var current = new DirectoryInfo(directory); current is not null; current = current.Parent)
            if (Directory.Exists(Path.Combine(current.FullName, "backend")) && File.Exists(Path.Combine(current.FullName, ".env"))) return current.FullName;
        return null;
    }

    public static string Resolve(IConfiguration configuration)
    {
        if (!string.IsNullOrWhiteSpace(configuration.GetConnectionString("Postgres")))
            return configuration.GetConnectionString("Postgres")!;
        var provider = configuration["DATABASE_PROVIDER"] ?? "Local";
        if (provider.Equals("Supabase", StringComparison.OrdinalIgnoreCase))
        {
            string Required(string key)
            {
                var value = configuration[key];
                if (string.IsNullOrWhiteSpace(value) || value.Contains("REPLACE", StringComparison.OrdinalIgnoreCase) || value.Contains("YOUR_", StringComparison.OrdinalIgnoreCase))
                    throw new InvalidOperationException($"Set {key} in the private root .env using Supabase Connect → Session pooler. Do not use an API key as the database password.");
                return value;
            }
            var host = Required("SUPABASE_DB_HOST");
            var user = Required("SUPABASE_DB_USER");
            var password = Required("SUPABASE_DB_PASSWORD");
            var port = int.Parse(configuration["SUPABASE_DB_PORT"] ?? "5432");
            if (port != 5432) throw new InvalidOperationException("Use Supabase Session pooler (port 5432) or a direct connection for this API and EF migrations, not transaction pooling on port 6543.");
            var certificate = configuration["SUPABASE_DB_ROOT_CERT"];
            if (!string.IsNullOrWhiteSpace(certificate))
            {
                certificate = Path.GetFullPath(certificate, FindRoot(Directory.GetCurrentDirectory()) ?? Directory.GetCurrentDirectory());
                if (!File.Exists(certificate)) throw new InvalidOperationException("SUPABASE_DB_ROOT_CERT points to a missing file. Use .config/supabase-ca.crt or download the CA from Supabase Database Settings -> SSL Configuration.");
            }
            return new NpgsqlConnectionStringBuilder {
                Host = host, Port = port, Database = configuration["SUPABASE_DB_NAME"] ?? "postgres",
                Username = user, Password = password, SslMode = SslMode.VerifyFull,
                RootCertificate = string.IsNullOrWhiteSpace(certificate) ? null : certificate,
                Timeout = 15, CommandTimeout = 60, MaxPoolSize = 10,
            }.ConnectionString;
        }
        if (!provider.Equals("Local", StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("DATABASE_PROVIDER must be Local or Supabase.");
        var localPassword = configuration["LOCAL_DB_PASSWORD"];
        if (string.IsNullOrWhiteSpace(localPassword)) throw new InvalidOperationException("Configure a PostgreSQL connection in .env (DATABASE_PROVIDER=Supabase or Local), or set ConnectionStrings__Postgres.");
        return new NpgsqlConnectionStringBuilder {
            Host = configuration["LOCAL_DB_HOST"] ?? "127.0.0.1", Port = int.Parse(configuration["LOCAL_DB_PORT"] ?? "5432"),
            Database = configuration["LOCAL_DB_NAME"] ?? "scholarhub", Username = configuration["LOCAL_DB_USER"] ?? "postgres", Password = localPassword,
        }.ConnectionString;
    }

    public static async Task<string> InspectSchema(string connection)
    {
        await using var db = new NpgsqlConnection(connection);
        await db.OpenAsync();
        await using var command = db.CreateCommand();
        command.CommandText = """
            SELECT CASE
              WHEN to_regclass('public."__EFMigrationsHistory"') IS NOT NULL THEN 'migrations'
              WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public'
                AND table_name IN ('Scholarships', 'Profiles', 'AspNetUsers', 'AspNetRoles', 'Announcements', 'Tracking')) THEN 'legacy'
              ELSE 'empty' END
            """;
        return (string)(await command.ExecuteScalarAsync())!;
    }
}
