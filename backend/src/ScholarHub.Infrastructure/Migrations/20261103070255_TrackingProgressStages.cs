using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ScholarHub.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class TrackingProgressStages : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("UPDATE \"Tracking\" SET \"Stage\" = 1 WHERE \"Stage\" = 0");
            migrationBuilder.CreateIndex(
                name: "IX_Notifications_EmailPending_CreatedAtUtc",
                table: "Notifications",
                columns: new[] { "EmailPending", "CreatedAtUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_Notifications_EmailPending_CreatedAtUtc",
                table: "Notifications");
        }
    }
}
