using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ScholarHub.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AnnouncementThreadsAndLikes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AnnouncementLikes",
                columns: table => new
                {
                    AnnouncementId = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<string>(type: "text", nullable: false),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false, defaultValueSql: "now()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AnnouncementLikes", x => new { x.AnnouncementId, x.UserId });
                    table.ForeignKey(
                        name: "FK_AnnouncementLikes_Announcements_AnnouncementId",
                        column: x => x.AnnouncementId,
                        principalTable: "Announcements",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_AnnouncementLikes_AspNetUsers_UserId",
                        column: x => x.UserId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Announcements_ScholarshipId_PublishedAtUtc_Id",
                table: "Announcements",
                columns: new[] { "ScholarshipId", "PublishedAtUtc", "Id" });

            migrationBuilder.CreateIndex(
                name: "IX_AnnouncementLikes_UserId",
                table: "AnnouncementLikes",
                column: "UserId");
            migrationBuilder.Sql("ALTER TABLE public.\"AnnouncementLikes\" ENABLE ROW LEVEL SECURITY;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AnnouncementLikes");

            migrationBuilder.DropIndex(
                name: "IX_Announcements_ScholarshipId_PublishedAtUtc_Id",
                table: "Announcements");
        }
    }
}
