using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using ScholarHub.Infrastructure;

[Authorize]
public sealed class ScholarHubHub(ScholarHubDbContext db) : Hub
{
    public static string InquiryGroup(Guid id) => $"inquiry:{id:N}";
    public static string UserGroup(string id) => $"user:{id}";
    public const string OfficerGroup = "officers";

    public override async Task OnConnectedAsync()
    {
        var user = Context.User!;
        var id = user.FindFirstValue(ClaimTypes.NameIdentifier);
        if (id is null || !user.IsInRole("Student") && !user.IsInRole("Osas") || user.IsInRole("Admin"))
        {
            Context.Abort();
            return;
        }
        await Groups.AddToGroupAsync(Context.ConnectionId, UserGroup(id));
        if (user.IsInRole("Osas")) await Groups.AddToGroupAsync(Context.ConnectionId, OfficerGroup);
        await base.OnConnectedAsync();
    }

    public async Task JoinInquiry(Guid inquiryId)
    {
        var user = Context.User!;
        var id = user.FindFirstValue(ClaimTypes.NameIdentifier);
        var officer = user.IsInRole("Osas") && !user.IsInRole("Admin");
        if (id is null || !officer && (!user.IsInRole("Student") ||
            !await db.StudentQuestions.AsNoTracking().AnyAsync(q => q.Id == inquiryId && q.StudentId == id, Context.ConnectionAborted)))
            throw new HubException("Inquiry unavailable.");
        if (officer && !await db.StudentQuestions.AsNoTracking().AnyAsync(q => q.Id == inquiryId, Context.ConnectionAborted))
            throw new HubException("Inquiry unavailable.");
        await Groups.AddToGroupAsync(Context.ConnectionId, InquiryGroup(inquiryId));
    }

    public Task LeaveInquiry(Guid inquiryId) => Groups.RemoveFromGroupAsync(Context.ConnectionId, InquiryGroup(inquiryId));
}

public sealed class RealtimePublisher(IHubContext<ScholarHubHub> hub, ILogger<RealtimePublisher> logger)
{
    public async Task InquiryMessage(Guid inquiryId, object message, CancellationToken ct)
    {
        try {
            await hub.Clients.Group(ScholarHubHub.InquiryGroup(inquiryId)).SendAsync("InquiryMessage", inquiryId.ToString(), message, ct);
            await InquiryChanged(inquiryId, ct);
        } catch (Exception error) when (!ct.IsCancellationRequested) { logger.LogWarning(error, "Live inquiry delivery failed for {InquiryId}", inquiryId); }
    }

    public async Task InquiryChanged(Guid inquiryId, CancellationToken ct)
    {
        try { await hub.Clients.Group(ScholarHubHub.OfficerGroup).SendAsync("InquiryChanged", inquiryId.ToString(), ct); }
        catch (Exception error) when (!ct.IsCancellationRequested) { logger.LogWarning(error, "Live inquiry update failed for {InquiryId}", inquiryId); }
    }

    public async Task NotificationChanged(string userId, CancellationToken ct)
    {
        try { await hub.Clients.Group(ScholarHubHub.UserGroup(userId)).SendAsync("NotificationChanged", ct); }
        catch (Exception error) when (!ct.IsCancellationRequested) { logger.LogWarning(error, "Live notification delivery failed for {UserId}", userId); }
    }
}
