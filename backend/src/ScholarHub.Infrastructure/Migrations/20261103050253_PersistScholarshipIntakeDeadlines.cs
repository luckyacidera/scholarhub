using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ScholarHub.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class PersistScholarshipIntakeDeadlines : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                UPDATE "Scholarships" SET "DeadlineAtUtc" = CASE "ProgramCode"
                    WHEN 'tes' THEN TIMESTAMPTZ '2026-11-06 15:59:00+00'
                    WHEN 'tdp' THEN TIMESTAMPTZ '2026-11-13 15:59:00+00'
                    WHEN 'odsp' THEN TIMESTAMPTZ '2026-11-20 15:59:00+00' END,
                  "DeadlineNote" = CASE "ProgramCode"
                    WHEN 'tes' THEN 'Campus document-preparation cutoff: 6 November 2026. Confirm the official application window with your campus TES focal person.'
                    WHEN 'tdp' THEN 'Campus document-preparation cutoff: 13 November 2026. Confirm the official submission window with the implementing HEI / CHED regional office.'
                    WHEN 'odsp' THEN 'Campus document-preparation cutoff: 20 November 2026. This planning date does not replace the application window announced by OWWA.' END
                WHERE "ProgramCode" IN ('tes','tdp','odsp') AND "DeadlineAtUtc" IS NULL;
                DELETE FROM "Announcements" WHERE "IsSample";
                """
            );
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Data-only migration: keep scheduling and inquiry history on rollback.
        }
    }
}
