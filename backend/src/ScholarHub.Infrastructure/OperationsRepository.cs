using Microsoft.EntityFrameworkCore;
using ScholarHub.Application;
using ScholarHub.Domain;

namespace ScholarHub.Infrastructure;

public sealed class OperationsRepository(ScholarHubDbContext db) : IOperationsRepository
{
    private static QuestionDto ToDto(StudentQuestion x) => new(x.Id.ToString(), x.ScholarshipId.ToString(),
        x.Subject, x.Message, x.Status.ToString(), x.Reply, x.CreatedAtUtc, x.RepliedAtUtc);
    private static NotificationDto ToDto(InAppNotification x) => new(x.Id.ToString(), x.Title, x.Body,
        x.RelatedPath, x.CreatedAtUtc, x.ReadAtUtc);
    private static AnnouncementDto ToDto(Announcement a) => new(a.Id.ToString(), a.ScholarshipId?.ToString(),
        a.Title, a.Provider, a.Category, a.Summary, a.Context, a.ToConfirm, a.SuggestedActions,
        a.OfficialUrl, new Uri(a.OfficialUrl).Host, a.PublishedAtUtc, a.VerifiedAtUtc, a.IsSample);
    private static async Task<PagedResult<TDto>> Page<T,TDto>(IQueryable<T> query, int page, int size,
        Func<T,TDto> projection, CancellationToken ct)
    {
        page = Math.Clamp(page,1,10000); size = Math.Clamp(size,1,50);
        var count = await query.CountAsync(ct);
        var values = await query.Skip((page - 1) * size).Take(size).ToListAsync(ct);
        return new PagedResult<TDto>(values.Select(projection).ToArray(),page,size,count);
    }

    public Task<PagedResult<AnnouncementDto>> ScholarshipAnnouncements(Guid scholarshipId,int page,int size,bool samples,CancellationToken ct) =>
        Page(db.Announcements.AsNoTracking().Where(x=>x.ScholarshipId==scholarshipId &&
            x.PublishedAtUtc!=null && !x.IsSample).OrderByDescending(x=>x.PublishedAtUtc),
            page,size,ToDto,ct);
    public async Task<DashboardDto> StudentDashboard(string userId, CancellationToken ct)
    {
        var now = DateTimeOffset.UtcNow;
        var visibleTracking = db.Tracking.Where(t => t.UserId == userId && db.Scholarships.Any(s => s.Id == t.ScholarshipId && s.Status != PublicationStatus.Archived));
        var count = await visibleTracking.CountAsync(ct);
        var preparing = await visibleTracking.CountAsync(t => t.Stage == TrackingStage.Preparing,ct);
        var upcoming = await (from t in db.Tracking join s in db.Scholarships on t.ScholarshipId equals s.Id
            where t.UserId == userId && s.Status != PublicationStatus.Archived && s.DeadlineAtUtc >= now && s.DeadlineAtUtc <= now.AddDays(14)
            select t).CountAsync(ct);
        return new(count,preparing,upcoming,await UnreadCount(userId,ct));
    }
    public Task<int> UnreadCount(string userId,CancellationToken ct) =>
        db.Notifications.CountAsync(x=>x.UserId==userId && x.ReadAtUtc==null,ct);
    public Task<PagedResult<NotificationDto>> Notifications(string userId,int page,int size,CancellationToken ct) =>
        Page(db.Notifications.AsNoTracking().Where(x=>x.UserId==userId).OrderByDescending(x=>x.CreatedAtUtc),
            page,size,ToDto,ct);
    public async Task<bool> MarkRead(string userId,Guid id,CancellationToken ct)
    {
        var notification=await db.Notifications.FirstOrDefaultAsync(x=>x.Id==id && x.UserId==userId,ct);
        if(notification is null) return false;
        notification.ReadAtUtc ??= DateTimeOffset.UtcNow;
        await db.SaveChangesAsync(ct);return true;
    }
    private Task<PagedResult<QuestionDto>> QuestionPage(IQueryable<StudentQuestion> query,int page,int size,CancellationToken ct) =>
        Page(query.OrderByDescending(q=>q.CreatedAtUtc).ThenBy(q=>q.Id).Select(q=>new QuestionDto(q.Id.ToString(),q.ScholarshipId.ToString(),q.Subject,q.Message,q.Status.ToString(),q.Reply,q.CreatedAtUtc,q.RepliedAtUtc,
            db.Scholarships.Where(s=>s.Id==q.ScholarshipId).Select(s=>s.Name).FirstOrDefault() ?? "Scholarship unavailable")),page,size,q=>q,ct);
    public Task<PagedResult<QuestionDto>> StudentQuestions(string userId,string? status,int page,int size,CancellationToken ct)
    {
        var query=db.StudentQuestions.AsNoTracking().Where(q=>q.StudentId==userId);
        if(status=="pending") query=query.Where(q=>q.Status==StudentQuestionStatus.Open);
        if(status=="answered") query=query.Where(q=>q.Status==StudentQuestionStatus.Answered);
        return QuestionPage(query,page,size,ct);
    }
    public async Task<QuestionCountsDto> StudentQuestionCounts(string userId,CancellationToken ct)
    {
        var counts=await db.StudentQuestions.AsNoTracking().Where(q=>q.StudentId==userId)
            .GroupBy(q=>q.Status).Select(group=>new {Status=group.Key,Count=group.Count()}).ToListAsync(ct);
        var pending=counts.Where(group=>group.Status==StudentQuestionStatus.Open).Sum(group=>group.Count);
        var answered=counts.Where(group=>group.Status==StudentQuestionStatus.Answered).Sum(group=>group.Count);
        return new(pending+answered,pending,answered);
    }
    public async Task<QuestionDto?> AskQuestion(string userId,QuestionInput input,CancellationToken ct)
    {
        if(!await db.Scholarships.AnyAsync(s=>s.Id==input.ScholarshipId &&
            (s.Status==PublicationStatus.Published || s.IsSample),ct)) return null;
        var question=StudentQuestion.Ask(userId,input.ScholarshipId,input.Subject,input.Message);
        db.StudentQuestions.Add(question);
        await db.SaveChangesAsync(ct);return ToDto(question);
    }
    public Task<PagedResult<QuestionDto>> OfficerQuestions(string? officerId,string? status,int page,int size,CancellationToken ct)
    {
        var query=db.StudentQuestions.AsNoTracking();
        if(officerId is not null) query=query.Where(q => db.Scholarships.Any(s => s.Id == q.ScholarshipId && s.CoordinatorId == officerId));
        if(status=="open") query=query.Where(x=>x.Status==StudentQuestionStatus.Open);
        if(status=="answered") query=query.Where(x=>x.Status==StudentQuestionStatus.Answered);
        return QuestionPage(query,page,size,ct);
    }
    public async Task<bool> ReplyToQuestion(Guid id,string officerId,string reply,CancellationToken ct)
    {
        var question=await db.StudentQuestions.FindAsync([id],ct);
        if(question is null || !await db.Scholarships.AnyAsync(s => s.Id == question.ScholarshipId && s.CoordinatorId == officerId, ct))return false;
        question.Answer(officerId,reply);
        db.Notifications.Add(new InAppNotification { UserId=question.StudentId,
            EmailPending=true, Title="Your scholarship question has a reply", Body=question.Subject,
            RelatedPath=$"/app/questions/{question.Id}" });
        db.AuditLogs.Add(new AuditLogEntry { ActorId=officerId,Action="question.replied",ResourceId=id.ToString() });
        await db.SaveChangesAsync(ct);return true;
    }
    public async Task<OfficerOverviewDto> OfficerOverview(string officerId,CancellationToken ct) => new(
        await db.Scholarships.CountAsync(x=>x.CoordinatorId == officerId && x.Status==PublicationStatus.Draft,ct),
        await db.Scholarships.CountAsync(x=>x.CoordinatorId == officerId && x.Status==PublicationStatus.InReview,ct),
        await db.Scholarships.CountAsync(x=>x.CoordinatorId == officerId && x.Status==PublicationStatus.Published,ct),
        await db.StudentQuestions.CountAsync(x=>x.Status==StudentQuestionStatus.Open && db.Scholarships.Any(s => s.Id == x.ScholarshipId && s.CoordinatorId == officerId),ct));
    public async Task<AdminOverviewDto> AdminOverview(CancellationToken ct) => new(
        await db.Users.CountAsync(ct), await db.Scholarships.CountAsync(ct),
        await db.Scholarships.CountAsync(x=>x.Status==PublicationStatus.Published,ct),
        await db.StudentQuestions.CountAsync(x=>x.Status==StudentQuestionStatus.Open,ct),
        await db.Notifications.CountAsync(ct));
    public Task<PagedResult<AuditLogEntry>> AdminAudit(int page,int size,CancellationToken ct) =>
        Page(db.AuditLogs.AsNoTracking().OrderByDescending(x=>x.AtUtc),page,size,x=>x,ct);
    public Task<PagedResult<AnnouncementDto>> OfficerAnnouncements(string officerId,int page,int size,CancellationToken ct) =>
        Page(db.Announcements.AsNoTracking().Where(x=>x.ScholarshipId!=null && db.Scholarships.Any(s=>s.Id==x.ScholarshipId && s.CoordinatorId==officerId)).OrderByDescending(x=>x.PublishedAtUtc),page,size,ToDto,ct);
    public async Task<AnnouncementDto?> EditAnnouncement(Guid id,AnnouncementInput input,string actorId,CancellationToken ct)
    {
        var notice=await db.Announcements.FindAsync([id],ct);
        if(notice is null)return null;
        if(notice.ScholarshipId is null || !await db.Scholarships.AnyAsync(s=>s.Id==notice.ScholarshipId && s.CoordinatorId==actorId,ct)) throw new UnauthorizedAccessException();
        Guid? linkedId=null;
        if(!string.IsNullOrWhiteSpace(input.ScholarshipId)) {
            if(!Guid.TryParse(input.ScholarshipId,out var key) ||
               !await db.Scholarships.AnyAsync(s=>s.Id==key,ct)) throw new ArgumentException("Invalid linked scholarship.");
            if(!await db.Scholarships.AnyAsync(s=>s.Id==key && s.CoordinatorId==actorId,ct)) throw new UnauthorizedAccessException();
            linkedId=key;
        }
        notice.Title=input.Title.Trim();notice.Provider=input.Provider.Trim();notice.Category=input.Category;
        notice.Summary=input.Summary.Trim();notice.Context=input.Context.Trim();notice.ToConfirm=input.ToConfirm.Take(20).ToList();
        notice.SuggestedActions=input.SuggestedActions.Take(20).ToList();notice.OfficialUrl=input.OfficialUrl.Trim();
        notice.ScholarshipId=linkedId;notice.VerifiedAtUtc=DateTimeOffset.UtcNow;
        notice.PublishedAtUtc=DateTimeOffset.UtcNow;notice.IsSample=false;
        db.AuditLogs.Add(new AuditLogEntry {ActorId=actorId,Action="announcement.updated",ResourceId=id.ToString()});
        await db.SaveChangesAsync(ct);return ToDto(notice);
    }
    public async Task<bool> DeleteAnnouncement(Guid id,string actorId,CancellationToken ct)
    {
        var notice=await db.Announcements.FindAsync([id],ct);
        if(notice is null)return false;
        if(notice.ScholarshipId is null || !await db.Scholarships.AnyAsync(s=>s.Id==notice.ScholarshipId && s.CoordinatorId==actorId,ct)) throw new UnauthorizedAccessException();
        db.Announcements.Remove(notice);
        db.AuditLogs.Add(new AuditLogEntry {ActorId=actorId,Action="announcement.deleted",ResourceId=id.ToString()});
        await db.SaveChangesAsync(ct);return true;
    }
}
