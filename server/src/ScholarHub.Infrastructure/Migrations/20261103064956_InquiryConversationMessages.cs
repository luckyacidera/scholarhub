using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ScholarHub.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class InquiryConversationMessages : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "InquiryMessages",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    QuestionId = table.Column<Guid>(type: "uuid", nullable: false),
                    AuthorId = table.Column<string>(type: "text", nullable: false),
                    IsOfficer = table.Column<bool>(type: "boolean", nullable: false),
                    Body = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_InquiryMessages", x => x.Id);
                    table.ForeignKey(
                        name: "FK_InquiryMessages_AspNetUsers_AuthorId",
                        column: x => x.AuthorId,
                        principalTable: "AspNetUsers",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_InquiryMessages_StudentQuestions_QuestionId",
                        column: x => x.QuestionId,
                        principalTable: "StudentQuestions",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_InquiryMessages_AuthorId",
                table: "InquiryMessages",
                column: "AuthorId");

            migrationBuilder.CreateIndex(
                name: "IX_InquiryMessages_QuestionId_CreatedAtUtc_Id",
                table: "InquiryMessages",
                columns: new[] { "QuestionId", "CreatedAtUtc", "Id" });
            migrationBuilder.Sql("ALTER TABLE public.\"InquiryMessages\" ENABLE ROW LEVEL SECURITY;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "InquiryMessages");
        }
    }
}
