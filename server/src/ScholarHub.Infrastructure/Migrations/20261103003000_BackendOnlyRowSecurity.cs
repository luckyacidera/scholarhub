using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace ScholarHub.Infrastructure.Migrations;

[DbContext(typeof(ScholarHubDbContext))]
[Migration("20261103003000_BackendOnlyRowSecurity")]
public sealed class BackendOnlyRowSecurity : Migration
{
    private static readonly string[] Tables = ["Announcements", "AspNetRoles", "AspNetUsers", "AspNetRoleClaims",
        "AspNetUserClaims", "AspNetUserLogins", "AspNetUserRoles", "AspNetUserTokens", "AuditLogs", "DataProtectionKeys",
        "Guides", "GuideProgress", "Notifications", "Profiles", "ReminderDispatches", "RequirementProgress", "Scholarships", "StudentQuestions", "Tracking"];

    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // This app uses its .NET API and ASP.NET Identity; browser Supabase roles have no policies.
        // The owner connection used by the backend can still access its own tables.
        foreach (var table in Tables)
            migrationBuilder.Sql($"ALTER TABLE public.\"{table}\" ENABLE ROW LEVEL SECURITY;");
    }

    protected override void Down(MigrationBuilder migrationBuilder)
    {
        foreach (var table in Tables)
            migrationBuilder.Sql($"ALTER TABLE public.\"{table}\" DISABLE ROW LEVEL SECURITY;");
    }
}
