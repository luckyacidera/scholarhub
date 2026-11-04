using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ScholarHub.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class StudentEligibilityAndCuratedCatalog : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "ApplicationsOpenAtUtc",
                table: "Scholarships",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "DeadlineNote",
                table: "Scholarships",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ProgramCode",
                table: "Scholarships",
                type: "character varying(30)",
                maxLength: 30,
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "SourceCheckedAtUtc",
                table: "Scholarships",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "EligibilityAnswersJson",
                table: "Profiles",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "EligibilityUpdatedAtUtc",
                table: "Profiles",
                type: "timestamp with time zone",
                nullable: true);

            // Replace the visible catalog once, while retaining historical questions and progress.
            migrationBuilder.Sql("UPDATE \"Scholarships\" SET \"Status\" = 3, \"IsSample\" = FALSE WHERE \"ProgramCode\" IS NULL;");

            migrationBuilder.CreateIndex(
                name: "IX_Scholarships_ProgramCode",
                table: "Scholarships",
                column: "ProgramCode",
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Scholarships_ProgramCode",
                table: "Scholarships");

            migrationBuilder.DropColumn(
                name: "ApplicationsOpenAtUtc",
                table: "Scholarships");

            migrationBuilder.DropColumn(
                name: "DeadlineNote",
                table: "Scholarships");

            migrationBuilder.DropColumn(
                name: "ProgramCode",
                table: "Scholarships");

            migrationBuilder.DropColumn(
                name: "SourceCheckedAtUtc",
                table: "Scholarships");

            migrationBuilder.DropColumn(
                name: "EligibilityAnswersJson",
                table: "Profiles");

            migrationBuilder.DropColumn(
                name: "EligibilityUpdatedAtUtc",
                table: "Profiles");
        }
    }
}
