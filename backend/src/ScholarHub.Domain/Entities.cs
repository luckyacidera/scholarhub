namespace ScholarHub.Domain;

public enum PublicationStatus { Draft, InReview, Published, Archived }
public enum TrackingStage { Interested = 0, Preparing = 1, Submitted = 2, Waiting = 3, Approved = 4 }

public sealed class Scholarship
{
    private Scholarship() { }
    public Guid Id { get; private set; } = Guid.NewGuid();
    public string Name { get; private set; } = "";
    public string Provider { get; private set; } = "";
    public string ProviderKey { get; private set; } = "";
    public string Type { get; private set; } = "";
    public string Audience { get; private set; } = "general";
    public string Description { get; private set; } = "";
    public string OfficialUrl { get; private set; } = "";
    public DateTimeOffset? DeadlineAtUtc { get; private set; }
    public DateTimeOffset LastUpdatedAtUtc { get; private set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? VerifiedAtUtc { get; private set; }
    public string? VerifiedBy { get; private set; }
    public PublicationStatus Status { get; private set; } = PublicationStatus.Draft;
    public bool IsSample { get; private set; }
    public List<string> EligibilityToConfirm { get; private set; } = [];
    public List<string> Requirements { get; private set; } = [];
    public string? BenefitAmount { get; private set; }
    public string? BenefitDuration { get; private set; }
    public string? ReturnService { get; private set; }
    public List<string> ApplicationSteps { get; private set; } = [];
    public string? ProgramCode { get; private set; }
    public DateTimeOffset? ApplicationsOpenAtUtc { get; private set; }
    public string? DeadlineNote { get; private set; }
    public DateTimeOffset? SourceCheckedAtUtc { get; private set; }
    public DateTimeOffset? PublishedAtUtc { get; private set; }
    public string Region { get; private set; } = "Nationwide";
    public string? CoordinatorId { get; private set; }

    public void AssignCoordinator(string officerId) => CoordinatorId = officerId;
    public void SetRegion(string region) {
        if (string.IsNullOrWhiteSpace(region) || region.Trim().Length > 80) throw new ArgumentException("Choose a valid scholarship location.");
        Region = region.Trim();
    }

    public void PublishCatalog(string programCode, DateTimeOffset? opens, string deadlineNote, DateTimeOffset sourceChecked)
    {
        ProgramCode = programCode;
        ApplicationsOpenAtUtc = opens?.ToUniversalTime();
        DeadlineNote = deadlineNote;
        SourceCheckedAtUtc = sourceChecked.ToUniversalTime();
        Status = PublicationStatus.Published;
        PublishedAtUtc ??= DateTimeOffset.UtcNow;
        IsSample = false;
    }

    public static Scholarship Create(string name, string provider, string providerKey, string type, string audience,
        string description, string officialUrl, DateTimeOffset? deadline, IEnumerable<string> eligibility,
        IEnumerable<string> requirements, bool isSample = false, string? benefitAmount = null,
        string? benefitDuration = null, string? returnService = null, IEnumerable<string>? applicationSteps = null)
    {
        Validate(name, provider, officialUrl);
        return new Scholarship {
            Name = name.Trim(), Provider = provider.Trim(), ProviderKey = providerKey.Trim().ToLowerInvariant(),
            Type = type.Trim(), Audience = audience.Trim().ToLowerInvariant(), Description = description.Trim(),
            OfficialUrl = officialUrl.Trim(), DeadlineAtUtc = deadline?.ToUniversalTime(),
            EligibilityToConfirm = eligibility.Select(s => s.Trim()).Where(s => s.Length > 0).Take(20).ToList(),
            Requirements = requirements.Select(s => s.Trim()).Where(s => s.Length > 0).Take(30).ToList(),
            IsSample = isSample,
            BenefitAmount = TrimLimit(benefitAmount, 160), BenefitDuration = TrimLimit(benefitDuration, 160),
            ReturnService = TrimLimit(returnService, 1000),
            ApplicationSteps = CleanSteps(applicationSteps)
        };
    }

    public void Edit(string name, string provider, string providerKey, string type, string audience,
        string description, string officialUrl, DateTimeOffset? deadline, IEnumerable<string> eligibility, IEnumerable<string> requirements, string? benefitAmount = null, string? benefitDuration = null,
        string? returnService = null, IEnumerable<string>? applicationSteps = null)
    {
        if (Status == PublicationStatus.Archived) throw new InvalidOperationException("Archived records cannot be edited.");
        Validate(name, provider, officialUrl);
        Name = name.Trim(); Provider = provider.Trim(); ProviderKey = providerKey.Trim().ToLowerInvariant();
        Type = type.Trim(); Audience = audience.Trim().ToLowerInvariant(); Description = description.Trim();
        OfficialUrl = officialUrl.Trim(); DeadlineAtUtc = deadline?.ToUniversalTime();
        EligibilityToConfirm = eligibility.Select(s => s.Trim()).Where(s => s.Length > 0).Take(20).ToList();
        Requirements = requirements.Select(s => s.Trim()).Where(s => s.Length > 0).Take(30).ToList();
        BenefitAmount = TrimLimit(benefitAmount, 160); BenefitDuration = TrimLimit(benefitDuration, 160);
        ReturnService = TrimLimit(returnService, 1000); ApplicationSteps = CleanSteps(applicationSteps);
        VerifiedBy = null; VerifiedAtUtc = null; IsSample = false;
        Status = PublicationStatus.Draft; LastUpdatedAtUtc = DateTimeOffset.UtcNow;
    }
    /// <summary>Students track document preparation; eligibility is assessed automatically from their profile.</summary>
    public bool IsChecklistItem(string item) => Requirements.Contains(item);

    public void SubmitReview()
    {
        if (Status != PublicationStatus.Draft) throw new InvalidOperationException("Only drafts can be submitted for review.");
        Status = PublicationStatus.InReview; LastUpdatedAtUtc = DateTimeOffset.UtcNow;
    }
    public void VerifyAndPublish(string officerId)
    {
        if (Status != PublicationStatus.InReview) throw new InvalidOperationException("Only in-review scholarships can be published.");
        if (string.IsNullOrWhiteSpace(officerId)) throw new ArgumentException("OSAS officer required.");
        Validate(Name, Provider, OfficialUrl);
        Status = PublicationStatus.Published; IsSample = false; VerifiedBy = officerId;
        PublishedAtUtc ??= DateTimeOffset.UtcNow;
        VerifiedAtUtc = DateTimeOffset.UtcNow; LastUpdatedAtUtc = DateTimeOffset.UtcNow;
    }
    public void Archive()
    {
        if (Status == PublicationStatus.Archived) return;
        Status = PublicationStatus.Archived; LastUpdatedAtUtc = DateTimeOffset.UtcNow;
    }
    private static string? TrimLimit(string? input, int limit)
    {
        if (string.IsNullOrWhiteSpace(input)) return null;
        if (input.Length > limit) throw new ArgumentException($"Program detail exceeds {limit} characters.");
        return input.Trim();
    }
    private static List<string> CleanSteps(IEnumerable<string>? steps) =>
        (steps ?? []).Select(x => x.Trim()).Where(x => x.Length is > 0 and <= 300).Take(12).ToList();
    private static void Validate(string name, string provider, string officialUrl)
    {
        if (string.IsNullOrWhiteSpace(name) || name.Length > 180) throw new ArgumentException("Scholarship name must be 1–180 characters.");
        if (string.IsNullOrWhiteSpace(provider) || provider.Length > 120) throw new ArgumentException("Provider must be 1–120 characters.");
        if (!Uri.TryCreate(officialUrl, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps || uri.UserInfo.Length > 0)
            throw new ArgumentException("A valid HTTPS official source URL is required.");
    }
}

public sealed class TrackedScholarship
{
    public string UserId { get; set; } = "";
    public Guid ScholarshipId { get; set; }
    public TrackingStage Stage { get; set; } = TrackingStage.Preparing;
    public DateTimeOffset ChangedAtUtc { get; set; } = DateTimeOffset.UtcNow;
}
public sealed class StudentProfile
{
    public string UserId { get; set; } = "";
    public string YearLevel { get; set; } = "";
    public string StudyField { get; set; } = "";
    public string? EmailForReminders { get; set; }
    public bool ReminderConsent { get; set; }
    public DateTimeOffset? ConsentAtUtc { get; set; }
    public string? EligibilityAnswersJson { get; set; }
    public DateTimeOffset? EligibilityUpdatedAtUtc { get; set; }
}
public sealed class Announcement
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid? ScholarshipId { get; set; }
    public string Title { get; set; } = "";
    public string Provider { get; set; } = "";
    public string Category { get; set; } = "advisory";
    public string Summary { get; set; } = "";
    public string Context { get; set; } = "";
    public List<string> ToConfirm { get; set; } = [];
    public List<string> SuggestedActions { get; set; } = [];
    public string OfficialUrl { get; set; } = "";
    public DateTimeOffset? PublishedAtUtc { get; set; }
    public DateTimeOffset? VerifiedAtUtc { get; set; }
    public bool IsSample { get; set; }
}
public sealed class AnnouncementLike
{
    public Guid AnnouncementId { get; set; }
    public string UserId { get; set; } = "";
    public DateTimeOffset CreatedAtUtc { get; set; } = DateTimeOffset.UtcNow;
}
public sealed class Guide
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Title { get; set; } = "";
    public string Category { get; set; } = "prepare";
    public string Summary { get; set; } = "";
    public string Lead { get; set; } = "";
    public string StepsJson { get; set; } = "[]";
    public List<string> Checklist { get; set; } = [];
    public string? SourceUrl { get; set; }
    public bool IsSample { get; set; }
}
public sealed class RequirementProgress
{
    public string UserId { get; set; } = "";
    public Guid ScholarshipId { get; set; }
    public string Requirement { get; set; } = "";
    public bool Completed { get; set; }
}
public sealed class GuideProgress
{
    public string UserId { get; set; } = "";
    public Guid GuideId { get; set; }
    public string Item { get; set; } = "";
    public bool Completed { get; set; }
}
public sealed class AuditLogEntry
{
    public long Id { get; set; }
    public string ActorId { get; set; } = "";
    public string Action { get; set; } = "";
    public string ResourceId { get; set; } = "";
    public DateTimeOffset AtUtc { get; set; } = DateTimeOffset.UtcNow;
}

public enum StudentQuestionStatus { Open, Answered }

public sealed class StudentQuestion
{
    private StudentQuestion() { }
    public Guid Id { get; private set; } = Guid.NewGuid();
    public string StudentId { get; private set; } = "";
    public Guid ScholarshipId { get; private set; }
    public string Subject { get; private set; } = "";
    public string Message { get; private set; } = "";
    public string? Reply { get; private set; }
    public string? RepliedBy { get; private set; }
    public DateTimeOffset CreatedAtUtc { get; private set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? RepliedAtUtc { get; private set; }
    public StudentQuestionStatus Status { get; private set; } = StudentQuestionStatus.Open;
    public static StudentQuestion Ask(string studentId, Guid scholarshipId, string subject, string message)
    {
        if (string.IsNullOrWhiteSpace(studentId) || string.IsNullOrWhiteSpace(subject) ||
            subject.Trim().Length > 160 || string.IsNullOrWhiteSpace(message) || message.Trim().Length > 2000)
            throw new ArgumentException("A subject (max 160) and question (max 2000) are required.");
        return new StudentQuestion { StudentId = studentId, ScholarshipId = scholarshipId,
            Subject = subject.Trim(), Message = message.Trim() };
    }
    public void RecordThreadMessage(bool officer, string authorId)
    {
        Status = officer ? StudentQuestionStatus.Answered : StudentQuestionStatus.Open;
        if (officer && Reply is null) { RepliedBy = authorId; RepliedAtUtc = DateTimeOffset.UtcNow; }
    }
    public void Answer(string officerId, string response)
    {
        if (Status != StudentQuestionStatus.Open) throw new InvalidOperationException("The question was already answered.");
        if (string.IsNullOrWhiteSpace(officerId) || string.IsNullOrWhiteSpace(response) || response.Trim().Length > 2000)
            throw new ArgumentException("An officer response of at most 2000 characters is required.");
        Reply = response.Trim(); RepliedBy = officerId; RepliedAtUtc = DateTimeOffset.UtcNow;
        Status = StudentQuestionStatus.Answered;
    }
}

public sealed class InquiryMessage
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid QuestionId { get; set; }
    public string AuthorId { get; set; } = "";
    public bool IsOfficer { get; set; }
    public string Body { get; set; } = "";
    public DateTimeOffset CreatedAtUtc { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class InAppNotification
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string UserId { get; set; } = "";
    public string Title { get; set; } = "";
    public string Body { get; set; } = "";
    public string? RelatedPath { get; set; }
    public DateTimeOffset CreatedAtUtc { get; set; } = DateTimeOffset.UtcNow;
    public bool EmailPending { get; set; }
    public DateTimeOffset? EmailSentAtUtc { get; set; }
    public DateTimeOffset? ReadAtUtc { get; set; }
}
