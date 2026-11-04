using ScholarHub.Infrastructure;

internal static class LocalDevelopmentSettings
{
    public static void Load(WebApplicationBuilder builder)
    {
        if (!builder.Environment.IsDevelopment()) return;
        var root = DatabaseConnection.FindRoot(builder.Environment.ContentRootPath);
        if (root is not null)
            builder.Configuration.AddInMemoryCollection(DatabaseConnection.ReadEnv(Path.Combine(root, ".env")));
        // Explicit process settings and command-line options take precedence over .env.
        builder.Configuration.AddEnvironmentVariables();
        builder.Configuration.AddCommandLine(Environment.GetCommandLineArgs().Skip(1).ToArray());
        builder.Configuration["ConnectionStrings:Postgres"] = DatabaseConnection.Resolve(builder.Configuration);
    }
}
