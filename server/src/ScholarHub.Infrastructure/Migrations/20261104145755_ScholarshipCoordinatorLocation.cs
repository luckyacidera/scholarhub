using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ScholarHub.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class ScholarshipCoordinatorLocation : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "CoordinatorId",
                table: "Scholarships",
                type: "character varying(450)",
                maxLength: 450,
                nullable: true);

            migrationBuilder.AddColumn<DateTimeOffset>(
                name: "PublishedAtUtc",
                table: "Scholarships",
                type: "timestamp with time zone",
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Region",
                table: "Scholarships",
                type: "character varying(80)",
                maxLength: 80,
                nullable: false,
                defaultValue: "Nationwide");

            migrationBuilder.CreateIndex(
                name: "IX_Scholarships_CoordinatorId",
                table: "Scholarships",
                column: "CoordinatorId");

            migrationBuilder.AddForeignKey(
                name: "FK_Scholarships_AspNetUsers_CoordinatorId",
                table: "Scholarships",
                column: "CoordinatorId",
                principalTable: "AspNetUsers",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);

            migrationBuilder.Sql("UPDATE \"Scholarships\" SET \"PublishedAtUtc\" = COALESCE(\"SourceCheckedAtUtc\", \"VerifiedAtUtc\", \"LastUpdatedAtUtc\") WHERE \"Status\" = 2 AND \"PublishedAtUtc\" IS NULL");
            migrationBuilder.Sql("UPDATE \"Scholarships\" SET \"Region\" = 'NCR' WHERE \"ProviderKey\" = 'university'");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Scholarships_AspNetUsers_CoordinatorId",
                table: "Scholarships");

            migrationBuilder.DropIndex(
                name: "IX_Scholarships_CoordinatorId",
                table: "Scholarships");

            migrationBuilder.DropColumn(
                name: "CoordinatorId",
                table: "Scholarships");

            migrationBuilder.DropColumn(
                name: "PublishedAtUtc",
                table: "Scholarships");

            migrationBuilder.DropColumn(
                name: "Region",
                table: "Scholarships");
        }
    }
}
