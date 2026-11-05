using ScholarHub.Domain;

namespace ScholarHub.Application;

public sealed record PagedResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int Total);
public sealed record ScholarshipDto(string Id, string Name, string Provider, string ProviderKey, string Type, string Audience,
    string Description, string OfficialUrl, string SourceDomain, DateTimeOffset? DeadlineAt,
    DateTimeOffset? VerifiedAt, DateTimeOffset? LastUpdatedAt, IReadOnlyList<string> EligibilityToConfirm,
    IReadOnlyList<string> SampleDocuments, bool IsSample, string Status,
    string? BenefitAmount = null, string? BenefitDuration = null, string? ReturnService = null,
    IReadOnlyList<string>? ApplicationSteps = null, string? ProgramCode = null,
    DateTimeOffset? ApplicationsOpenAt = null, string? DeadlineNote = null, DateTimeOffset? SourceCheckedAt = null,
    string Region = "Nationwide", DateTimeOffset? PublishedAt = null, string? CoordinatorId = null);
public sealed record AnnouncementDto(string Id, string? ScholarshipId, string Title, string Provider, string Category,
    string Summary, string Context, IReadOnlyList<string> ToConfirm, IReadOnlyList<string> SuggestedActions,
    string OfficialUrl, string SourceDomain, DateTimeOffset? PublishedAt, DateTimeOffset? VerifiedAt, bool IsSample);
public sealed record GuideStepDto(string Heading, string Explanation);
public sealed record GuideDto(string Id, string Title, string Category, string Summary, string Lead,
    IReadOnlyList<GuideStepDto> Steps, IReadOnlyList<string> Checklist, string? RelatedScholarshipId,
    string? SourceUrl, string? SourceDomain, bool IsSample);
public sealed record TrackDto(string ScholarshipId, string Stage, DateTimeOffset ChangedAt);
public sealed record ProfileDto(string YearLevel, string StudyField, string? EmailForReminders,
    bool ReminderConsent, DateTimeOffset? ConsentAt, Eligibility.EligibilityWizardInput? EligibilityAnswers = null,
    DateTimeOffset? EligibilityUpdatedAt = null);
public sealed record ScholarshipInput(string Name, string Provider, string ProviderKey, string Type, string Audience,
    string Description, string OfficialUrl, DateTimeOffset? DeadlineAt, List<string> EligibilityToConfirm,
    List<string> Requirements, string? BenefitAmount = null, string? BenefitDuration = null,
    string? ReturnService = null, List<string>? ApplicationSteps = null, string Region = "Nationwide");
public sealed record AnnouncementInput(string Title, string Provider, string Category, string Summary, string Context,
    List<string> ToConfirm, List<string> SuggestedActions, string OfficialUrl, string? ScholarshipId);
public sealed record GuideInput(string Title, string Category, string Summary, string Lead, List<GuideStepDto> Steps,
    List<string> Checklist, string? SourceUrl);
public sealed record EligibilityRequest(string ScholarshipId, string YearLevel, string Field, bool OfwDependent);
public sealed record EligibilityResult(string Status, IReadOnlyList<string> Reasons,
    string Disclaimer = "Possible match only. The provider decides final eligibility.");
public sealed record ProfileInput(string YearLevel, string StudyField, string? EmailForReminders, bool ReminderConsent);

public interface IPortalRepository
{
    Task<PagedResult<ScholarshipDto>> SearchScholarships(string? search, string? provider, int page, int size, bool includeSamples, CancellationToken ct, string? deadline = null, string? region = null, string? course = null, string? year = null, string? trackedFirstUserId = null);
    Task<PagedResult<ScholarshipDto>> SearchTrackedScholarships(string userId, string? search, TrackingStage? stage, int page, int size, CancellationToken ct);
    Task<ScholarshipDto?> FindScholarship(string id, bool includeSamples, CancellationToken ct);
    Task<PagedResult<AnnouncementDto>> SearchAnnouncements(string? search, string? category, int page, int size, bool includeSamples, CancellationToken ct);
    Task<PagedResult<GuideDto>> SearchGuides(string? search, string? category, int page, int size, bool includeSamples, CancellationToken ct);
    Task<IReadOnlyList<TrackDto>> GetTracking(string userId, CancellationToken ct);
    Task<bool> PutTracking(string userId, Guid id, TrackingStage stage, CancellationToken ct);
    Task DeleteTracking(string userId, Guid id, CancellationToken ct);
    Task<ProfileDto> GetProfile(string userId, CancellationToken ct);
    Task SaveProfile(string userId, ProfileInput profile, CancellationToken ct);
    Task DeleteProfile(string userId, CancellationToken ct);
    Task<IReadOnlyDictionary<string, bool>> GetRequirements(string userId, Guid id, CancellationToken ct);
    Task<bool> PutRequirements(string userId, Guid id, IReadOnlyDictionary<string,bool> items, CancellationToken ct);
    Task<bool> PutRequirement(string userId, Guid id, string requirement, bool complete, CancellationToken ct);
    Task<IReadOnlyDictionary<string,bool>> GetGuideProgress(string userId,Guid guideId,CancellationToken ct);
    Task PutGuideProgress(string userId,Guid guideId,string item,bool complete,CancellationToken ct);
    Task<PagedResult<ScholarshipDto>> AdminScholarships(int page, int size, CancellationToken ct, string? coordinatorId = null);
    Task<ScholarshipDto> CreateScholarship(ScholarshipInput input, string actorId, CancellationToken ct);
    Task<ScholarshipDto?> EditScholarship(Guid id, ScholarshipInput input, string actorId, CancellationToken ct);
    Task<ScholarshipDto?> TransitionScholarship(Guid id, string action, string actorId, CancellationToken ct);
    Task<AnnouncementDto> PublishAnnouncement(AnnouncementInput input, string actorId, CancellationToken ct);
    Task<GuideDto> PublishGuide(GuideInput input, string actorId, CancellationToken ct);
    Task<IReadOnlyList<AuditLogEntry>> GetAudit(int page, int size, CancellationToken ct);
    Task Audit(string actorId, string action, string resourceId, CancellationToken ct);
}

public sealed class SearchScholarshipsHandler(IPortalRepository repository)
{
    public Task<PagedResult<ScholarshipDto>> Handle(string? search, string? provider, int page, int pageSize, bool showSamples, CancellationToken ct, string? deadline = null, string? region = null, string? course = null, string? year = null, string? trackedFirstUserId = null) =>
        repository.SearchScholarships(search, provider, Math.Clamp(page, 1, 10000), Math.Clamp(pageSize, 1, 50), showSamples, ct, deadline, region, course, year, trackedFirstUserId);
}
public sealed class EligibilityHandler(IPortalRepository repository)
{
    public async Task<EligibilityResult?> Handle(EligibilityRequest request, bool samples, CancellationToken ct)
    {
        var item = await repository.FindScholarship(request.ScholarshipId, samples, ct);
        if (item is null) return null;
        // A screening heuristic, deliberately conservative; no claim of final eligibility.
        var reasons = new List<string>();
        if (item.Audience == "incoming" && request.YearLevel != "incoming")
            reasons.Add("The published audience focuses on incoming students; verify other routes.");
        if (item.Audience == "stem" && request.Field != "stem")
            reasons.Add("The published audience focuses on science/technology fields; check covered degrees.");
        if (item.Audience == "ofw" && !request.OfwDependent)
            reasons.Add("The published audience references OFW dependents; verify the official restrictions.");
        if (reasons.Count == 0) reasons.Add("No mismatch was found in the limited screening questions. Other criteria are not assessed.");
        return new EligibilityResult(reasons.Count == 1 && reasons[0].StartsWith("No mismatch", StringComparison.Ordinal)
            ? "possibleMatch" : "possibleMismatch", reasons);
    }
}

public sealed record QuestionInput(Guid ScholarshipId, string Subject, string Message);
public sealed record QuestionReplyInput(string Reply);
public sealed record QuestionDto(string Id, string ScholarshipId, string Subject, string Message,
    string Status, string? Reply, DateTimeOffset CreatedAtUtc, DateTimeOffset? RepliedAtUtc, string ScholarshipName = "");
public sealed record QuestionCountsDto(int All, int Pending, int Answered);
public sealed record NotificationDto(string Id, string Title, string Body, string? RelatedPath,
    DateTimeOffset CreatedAtUtc, DateTimeOffset? ReadAtUtc);
public sealed record DashboardDto(int Tracked, int Preparing, int UpcomingDeadlines, int UnreadNotifications);
public sealed record OfficerOverviewDto(int Draft, int InReview, int Published, int OpenQuestions);
public sealed record AdminOverviewDto(int Users, int Scholarships, int Published, int OpenQuestions, int Notifications);

public interface IOperationsRepository
{
    Task<PagedResult<AnnouncementDto>> ScholarshipAnnouncements(Guid scholarshipId, int page, int size, bool samples, CancellationToken ct);
    Task<DashboardDto> StudentDashboard(string userId, CancellationToken ct);
    Task<PagedResult<NotificationDto>> Notifications(string userId, int page, int size, CancellationToken ct);
    Task<int> UnreadCount(string userId, CancellationToken ct);
    Task<bool> MarkRead(string userId, Guid id, CancellationToken ct);
    Task<PagedResult<QuestionDto>> StudentQuestions(string userId, string? status, int page, int size, CancellationToken ct);
    Task<QuestionCountsDto> StudentQuestionCounts(string userId, CancellationToken ct);
    Task<QuestionDto?> AskQuestion(string userId, QuestionInput input, CancellationToken ct);
    Task<PagedResult<QuestionDto>> OfficerQuestions(string? officerId, string? status, int page, int size, CancellationToken ct);
    Task<bool> ReplyToQuestion(Guid questionId, string officerId, string reply, CancellationToken ct);
    Task<OfficerOverviewDto> OfficerOverview(string officerId, CancellationToken ct);
    Task<AdminOverviewDto> AdminOverview(CancellationToken ct);
    Task<PagedResult<AuditLogEntry>> AdminAudit(int page,int size,CancellationToken ct);
    Task<PagedResult<AnnouncementDto>> OfficerAnnouncements(string officerId, int page, int size, CancellationToken ct);
    Task<AnnouncementDto?> EditAnnouncement(Guid id, AnnouncementInput input, string actorId, CancellationToken ct);
    Task<bool> DeleteAnnouncement(Guid id, string actorId, CancellationToken ct);
}
