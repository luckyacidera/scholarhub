using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using ScholarHub.Domain;
using ScholarHub.Infrastructure;

public sealed record InquiryMessageInput(string Reply);
public sealed record InquiryMessageDto(Guid Id, string Body, bool IsOfficer, DateTimeOffset CreatedAtUtc);
public static class InquiryMessageEndpoints
{
    public static void Map(RouteGroupBuilder group, bool officer, bool admin = false)
    {
        group.MapGet("/questions/{id:guid}/messages", async (Guid id, int? page, int? pageSize,
            ClaimsPrincipal user, ScholarHubDbContext db, CancellationToken ct) => {
            var actor = user.FindFirstValue(ClaimTypes.NameIdentifier)!;
            if (!await db.StudentQuestions.AnyAsync(q => q.Id == id && (admin || (officer
                ? db.Scholarships.Any(s => s.Id == q.ScholarshipId && s.CoordinatorId == actor)
                : q.StudentId == actor)), ct)) return Results.NotFound();
            var number = Math.Max(1, page ?? 1); var size = Math.Clamp(pageSize ?? 30, 1, 50);
            var query = db.InquiryMessages.AsNoTracking().Where(m => m.QuestionId == id);
            var total = await query.CountAsync(ct);
            var items = await query.OrderByDescending(m => m.CreatedAtUtc).ThenByDescending(m => m.Id)
                .Skip((number - 1) * size).Take(size).Select(m => new InquiryMessageDto(m.Id, m.Body, m.IsOfficer, m.CreatedAtUtc)).ToListAsync(ct);
            return Results.Ok(new { items, page = number, pageSize = size, total });
        });
        group.MapPost("/questions/{id:guid}/messages", async (Guid id, InquiryMessageInput input,
            ClaimsPrincipal user, ScholarHubDbContext db, RealtimePublisher realtime, CancellationToken ct) => {
            if (string.IsNullOrWhiteSpace(input.Reply) || input.Reply.Trim().Length > 2000)
                return Results.BadRequest(new { message = "Enter a reply between 1 and 2000 characters." });
            var actor = user.FindFirstValue(ClaimTypes.NameIdentifier)!;
            await using var transaction = await db.Database.BeginTransactionAsync(ct);
            // Serialize replies on the parent so inquiry status follows committed conversation order.
            var question = await db.StudentQuestions.FromSqlInterpolated($"SELECT * FROM \"StudentQuestions\" WHERE \"Id\" = {id} FOR UPDATE").SingleOrDefaultAsync(ct);
            if (question is null || (admin ? false : officer
                ? !await db.Scholarships.AnyAsync(s => s.Id == question.ScholarshipId && s.CoordinatorId == actor, ct)
                : question.StudentId != actor)) return Results.NotFound();
            var message = new InquiryMessage { QuestionId = id, AuthorId = actor, IsOfficer = officer, Body = input.Reply.Trim() };
            db.InquiryMessages.Add(message); question.RecordThreadMessage(officer, actor);
            db.AuditLogs.Add(new AuditLogEntry { ActorId = actor, Action = "question.message", ResourceId = id.ToString() });
            if (officer) db.Notifications.Add(new InAppNotification { UserId = question.StudentId, EmailPending = true, Title = "The scholarship office replied", Body = "Open your inquiry to read the latest response.", RelatedPath = $"/app/questions/{id}" });
            await db.SaveChangesAsync(ct); await transaction.CommitAsync(ct);
            var result = new InquiryMessageDto(message.Id, message.Body, officer, message.CreatedAtUtc);
            _ = realtime.InquiryMessage(id, result, CancellationToken.None);
            if (officer) _ = realtime.NotificationChanged(question.StudentId, CancellationToken.None);
            return Results.Created($"/api/{(admin ? "admin/" : officer ? "osas/" : "")}questions/{id}/messages", result);
        }).RequireRateLimiting("reactions");
    }
}
