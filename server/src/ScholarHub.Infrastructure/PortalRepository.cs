using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using ScholarHub.Application;
using ScholarHub.Domain;

namespace ScholarHub.Infrastructure;

public sealed class PortalRepository(ScholarHubDbContext db) : IPortalRepository
{
    private static ScholarshipDto ToDto(Scholarship s) => new(
        s.Id.ToString(), s.Name, s.Provider, s.ProviderKey, s.Type, s.Audience, s.Description,
        s.OfficialUrl, new Uri(s.OfficialUrl).Host, s.DeadlineAtUtc, s.VerifiedAtUtc,
        s.LastUpdatedAtUtc, s.EligibilityToConfirm, s.Requirements, s.IsSample, s.Status.ToString(),
        s.BenefitAmount, s.BenefitDuration, s.ReturnService, s.ApplicationSteps,
        s.ProgramCode, s.ApplicationsOpenAtUtc, s.DeadlineNote, s.SourceCheckedAtUtc,
        s.Region, s.PublishedAtUtc, s.CoordinatorId);
    private static AnnouncementDto ToDto(Announcement a) => new(
        a.Id.ToString(), a.ScholarshipId?.ToString(), a.Title, a.Provider, a.Category, a.Summary,
        a.Context, a.ToConfirm, a.SuggestedActions, a.OfficialUrl,
        new Uri(a.OfficialUrl).Host, a.PublishedAtUtc, a.VerifiedAtUtc, a.IsSample);
    private static GuideDto ToDto(Guide g) => new(g.Id.ToString(), g.Title, g.Category, g.Summary, g.Lead,
        JsonSerializer.Deserialize<List<GuideStepDto>>(g.StepsJson) ?? [], g.Checklist, null,
        g.SourceUrl, g.SourceUrl is null ? null : new Uri(g.SourceUrl).Host, g.IsSample);
    public Task<PagedResult<ScholarshipDto>> SearchScholarships(string? search, string? provider, int page, int size, bool includeSamples, CancellationToken ct, string? deadline = null, string? region = null, string? course = null, string? year = null, string? trackedFirstUserId = null) =>
        SearchScholarshipPage(search,provider,page,size,includeSamples,ct,deadline:deadline,region:region,course:course,year:year,trackedFirstUserId:trackedFirstUserId);
    public Task<PagedResult<ScholarshipDto>> SearchTrackedScholarships(string userId, string? search, TrackingStage? stage, int page, int size, CancellationToken ct) =>
        SearchScholarshipPage(search,null,Math.Clamp(page,1,10000),Math.Clamp(size,1,50),false,ct,userId,stage);
    private async Task<PagedResult<ScholarshipDto>> SearchScholarshipPage(string? search, string? provider, int page, int size, bool includeSamples, CancellationToken ct, string? userId=null, TrackingStage? stage=null, string? deadline=null, string? region=null, string? course=null, string? year=null, string? trackedFirstUserId=null)
    {
        var q = db.Scholarships.AsNoTracking().Where(s => s.Status != PublicationStatus.Archived && (s.Status == PublicationStatus.Published || (includeSamples && s.IsSample)));
        if (userId is not null) q = q.Where(s=>db.Tracking.Any(t=>t.UserId==userId && t.ScholarshipId==s.Id && (stage==null || t.Stage==stage)));
        if (!string.IsNullOrWhiteSpace(provider) && provider != "all") q = q.Where(s => s.ProviderKey == provider);
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = $"%{search.Trim().Replace("%", "\\%", StringComparison.Ordinal).Replace("_", "\\_", StringComparison.Ordinal)}%";
            q = q.Where(s => EF.Functions.ILike(s.Name, term, "\\") || EF.Functions.ILike(s.Provider, term, "\\"));
        }
        var today = new DateTimeOffset(DateTimeOffset.UtcNow.ToOffset(TimeSpan.FromHours(8)).Date, TimeSpan.FromHours(8)).ToUniversalTime();
        if (deadline == "week") q = q.Where(s => s.DeadlineAtUtc >= today && s.DeadlineAtUtc < today.AddDays(7));
        else if (deadline == "month") q = q.Where(s => s.DeadlineAtUtc >= today && s.DeadlineAtUtc < today.AddDays(30));
        else if (deadline == "later") q = q.Where(s => s.DeadlineAtUtc >= today.AddDays(30));
        else if (deadline == "unconfirmed") q = q.Where(s => s.DeadlineAtUtc == null);
        // Nationwide programs remain visible when filtering to a student's region.
        var regionName = region?.ToLowerInvariant() switch {
            "ncr" => "NCR", "car" => "CAR", "i" => "Region I", "ii" => "Region II",
            "iii" => "Region III", "iv-a" => "Region IV-A", "mimaropa" => "MIMAROPA",
            "v" => "Region V", "vi" => "Region VI", "vii" => "Region VII",
            "viii" => "Region VIII", "ix" => "Region IX", "x" => "Region X",
            "xi" => "Region XI", "xii" => "Region XII", "xiii" => "Caraga",
            "barmm" => "BARMM", _ => null
        };
        if (regionName is not null) q = q.Where(s => s.Region == "Nationwide" || s.Region == regionName);
        if (course == "stem") q = q.Where(s => s.Audience == "stem" || EF.Functions.ILike(s.Name,"%science%") || EF.Functions.ILike(s.Description,"%engineering%") || EF.Functions.ILike(s.Description,"%technology%"));
        else if (course == "agriculture") q = q.Where(s => EF.Functions.ILike(s.Name,"%agricultur%") || EF.Functions.ILike(s.Name,"%coconut%") || EF.Functions.ILike(s.Description,"%agricultur%") || EF.Functions.ILike(s.Description,"%fisher%"));
        else if (course == "health") q = q.Where(s => EF.Functions.ILike(s.Name,"%health%") || EF.Functions.ILike(s.Description,"%health%") || EF.Functions.ILike(s.Description,"%medical%") || EF.Functions.ILike(s.Description,"%nursing%"));
        else if (course == "education") q = q.Where(s => EF.Functions.ILike(s.Name,"%education%") || EF.Functions.ILike(s.Description,"%education%") || EF.Functions.ILike(s.Description,"%teacher%"));
        else if (course == "business") q = q.Where(s => EF.Functions.ILike(s.Name,"%business%") || EF.Functions.ILike(s.Description,"%business%") || EF.Functions.ILike(s.Description,"%account%") || EF.Functions.ILike(s.Description,"%finance%"));
        else if (course == "arts") q = q.Where(s => EF.Functions.ILike(s.Name,"%arts%") || EF.Functions.ILike(s.Description,"%arts%") || EF.Functions.ILike(s.Description,"%humanities%"));
        if (year == "graduate") q = q.Where(s => s.ProgramCode == "dost-asthrdp" || s.ProgramCode == "dost-erdt" || EF.Functions.ILike(s.Name,"%graduate%"));
        else if (year is "incoming" or "1") q = q.Where(s => s.ProgramCode != "dost-jlss" && s.ProgramCode != "dost-asthrdp" && s.ProgramCode != "dost-erdt" && !EF.Functions.ILike(s.Name,"%graduate%"));
        else if (year is "2" or "3" or "4") q = q.Where(s => s.Audience != "incoming" && s.ProgramCode != "dost-asthrdp" && s.ProgramCode != "dost-erdt" && !EF.Functions.ILike(s.Name,"%graduate%"));
        if (year is "2" or "4") q = q.Where(s => s.ProgramCode != "dost-jlss");
        var count = await q.CountAsync(ct);
        var ordered = trackedFirstUserId is null ? q.OrderBy(s => 0) :
            q.OrderBy(s => db.Tracking.Any(t => t.UserId == trackedFirstUserId && t.ScholarshipId == s.Id) ? 0 : 1);
        var rows = await ordered.ThenBy(s => s.DeadlineAtUtc < today ? 2 : s.DeadlineAtUtc == null ? 1 : 0).ThenBy(s => s.DeadlineAtUtc).ThenBy(s => s.Name).ThenBy(s => s.Id)
            .Skip((page - 1) * size).Take(size).ToListAsync(ct);
        return new PagedResult<ScholarshipDto>(rows.Select(ToDto).ToList(), page, size, count);
    }
    public async Task<ScholarshipDto?> FindScholarship(string id, bool includeSamples, CancellationToken ct)
    {
        if (!Guid.TryParse(id, out var key)) return null;
        var s = await db.Scholarships.AsNoTracking().FirstOrDefaultAsync(s => s.Id == key &&
            s.Status != PublicationStatus.Archived && (s.Status == PublicationStatus.Published || (includeSamples && s.IsSample)), ct);
        return s is null ? null : ToDto(s);
    }
    public async Task<PagedResult<AnnouncementDto>> SearchAnnouncements(string? search, string? category, int page, int size, bool samples, CancellationToken ct)
    {
        var q = db.Announcements.AsNoTracking().Where(a => a.PublishedAtUtc != null && !a.IsSample);
        if (!string.IsNullOrWhiteSpace(category) && category != "all") q = q.Where(a => a.Category == category);
        if (!string.IsNullOrWhiteSpace(search)) q = q.Where(a => EF.Functions.ILike(a.Title, $"%{search.Trim()}%"));
        var count = await q.CountAsync(ct);
        var rows = await q.OrderByDescending(a => a.PublishedAtUtc).ThenBy(a => a.Title).Skip((page-1)*size).Take(size).ToListAsync(ct);
        return new(rows.Select(ToDto).ToList(), page, size, count);
    }
    public async Task<PagedResult<GuideDto>> SearchGuides(string? search, string? category, int page, int size, bool samples, CancellationToken ct)
    {
        var q = db.Guides.AsNoTracking().Where(g => !g.IsSample || samples);
        if (!string.IsNullOrWhiteSpace(category) && category != "all") q = q.Where(g => g.Category == category);
        if (!string.IsNullOrWhiteSpace(search)) q = q.Where(g => EF.Functions.ILike(g.Title, $"%{search.Trim()}%"));
        var count = await q.CountAsync(ct);
        var rows = await q.OrderBy(g => g.Title).Skip((page-1)*size).Take(size).ToListAsync(ct);
        return new(rows.Select(ToDto).ToList(), page, size, count);
    }
    public async Task<IReadOnlyList<TrackDto>> GetTracking(string userId, CancellationToken ct) =>
        (await db.Tracking.AsNoTracking().Where(t => t.UserId == userId && db.Scholarships.Any(s => s.Id == t.ScholarshipId && s.Status != PublicationStatus.Archived)).OrderByDescending(t => t.ChangedAtUtc).ToListAsync(ct))
            .Select(t => new TrackDto(t.ScholarshipId.ToString(), (t.Stage == TrackingStage.Interested ? TrackingStage.Preparing : t.Stage).ToString().ToLowerInvariant(), t.ChangedAtUtc)).ToList();
    public async Task<bool> PutTracking(string userId, Guid id, TrackingStage stage, CancellationToken ct)
    {
        if (!await db.Scholarships.AnyAsync(s => s.Id == id && (s.Status == PublicationStatus.Published || s.IsSample), ct)) return false;
        var item = await db.Tracking.FindAsync([userId, id], ct);
        if (item is null) db.Tracking.Add(new TrackedScholarship { UserId = userId, ScholarshipId = id, Stage = stage == TrackingStage.Interested ? TrackingStage.Preparing : stage });
        else { item.Stage = stage == TrackingStage.Interested ? TrackingStage.Preparing : stage; item.ChangedAtUtc = DateTimeOffset.UtcNow; }
        await db.SaveChangesAsync(ct); return true;
    }
    public async Task DeleteTracking(string userId, Guid id, CancellationToken ct)
    {
        await db.Tracking.Where(t => t.UserId == userId && t.ScholarshipId == id).ExecuteDeleteAsync(ct);
    }
    public async Task<ProfileDto> GetProfile(string userId, CancellationToken ct)
    {
        var p = await db.Profiles.AsNoTracking().FirstOrDefaultAsync(p => p.UserId == userId, ct);
        return p is null ? new("", "", null, false, null) : new(p.YearLevel, p.StudyField, p.EmailForReminders, p.ReminderConsent, p.ConsentAtUtc,
            p.EligibilityAnswersJson is { } json ? JsonSerializer.Deserialize<ScholarHub.Application.Eligibility.EligibilityWizardInput>(json) : null,
            p.EligibilityUpdatedAtUtc);
    }
    public async Task SaveProfile(string userId, ProfileInput input, CancellationToken ct)
    {
        var p = await db.Profiles.FindAsync([userId], ct);
        if (p is null) { p = new StudentProfile { UserId = userId }; db.Profiles.Add(p); }
        p.YearLevel = input.YearLevel; p.StudyField = input.StudyField;
        p.ReminderConsent = input.ReminderConsent;
        p.EmailForReminders = input.ReminderConsent ? input.EmailForReminders?.Trim() : null;
        p.ConsentAtUtc = input.ReminderConsent ? DateTimeOffset.UtcNow : null;
        await db.SaveChangesAsync(ct);
    }
    public async Task DeleteProfile(string userId, CancellationToken ct) =>
        _ = await db.Profiles.Where(p => p.UserId == userId).ExecuteDeleteAsync(ct);
    public async Task<IReadOnlyDictionary<string, bool>> GetRequirements(string userId, Guid id, CancellationToken ct) =>
        await db.RequirementProgress.AsNoTracking().Where(r => r.UserId == userId && r.ScholarshipId == id)
            .ToDictionaryAsync(r => r.Requirement, r => r.Completed, ct);
    public async Task<bool> PutRequirement(string userId, Guid id, string requirement, bool complete, CancellationToken ct)
    {
        // Checklist edits are personal progress, only for a scholarship the student tracks.
        if (!await db.Tracking.AnyAsync(x => x.UserId == userId && x.ScholarshipId == id, ct)) return false;
        var scholarship = await db.Scholarships.FindAsync([id], ct);
        if (scholarship is null || !scholarship.IsChecklistItem(requirement)) return false;
        var row = await db.RequirementProgress.FindAsync([userId, id, requirement], ct);
        if (row is null) db.RequirementProgress.Add(new RequirementProgress { UserId = userId, ScholarshipId = id, Requirement = requirement, Completed = complete });
        else row.Completed = complete;
        await db.SaveChangesAsync(ct);
        return true;
    }
    public async Task<bool> PutRequirements(string userId, Guid id, IReadOnlyDictionary<string,bool> items, CancellationToken ct)
    {
        var scholarship=await db.Scholarships.AsNoTracking().SingleOrDefaultAsync(s=>s.Id==id && s.Status==PublicationStatus.Published,ct);
        if(scholarship is null || items.Keys.Any(key=>!scholarship.IsChecklistItem(key))) return false;
        await using var transaction=await db.Database.BeginTransactionAsync(ct);
        var json=JsonSerializer.Serialize(items);
        // Both upserts are atomic. Concurrent checkboxes do not race to create the tracking row.
        await db.Database.ExecuteSqlInterpolatedAsync($"""
            WITH tracked AS (
              INSERT INTO "Tracking" ("UserId", "ScholarshipId", "Stage", "ChangedAtUtc")
              VALUES ({userId}, {id}, 1, now())
              ON CONFLICT ("UserId", "ScholarshipId") DO NOTHING
            )
            INSERT INTO "RequirementProgress" ("UserId", "ScholarshipId", "Requirement", "Completed")
            SELECT {userId}, {id}, key, value::boolean FROM jsonb_each_text(CAST({json} AS jsonb))
            ON CONFLICT ("UserId", "ScholarshipId", "Requirement") DO UPDATE SET "Completed" = EXCLUDED."Completed"
            """,ct);
        await transaction.CommitAsync(ct); return true;
    }
    public async Task<IReadOnlyDictionary<string,bool>> GetGuideProgress(string userId,Guid guideId,CancellationToken ct) =>
        await db.GuideProgress.AsNoTracking().Where(g=>g.UserId==userId && g.GuideId==guideId)
            .ToDictionaryAsync(g=>g.Item,g=>g.Completed,ct);
    public async Task PutGuideProgress(string userId,Guid guideId,string item,bool complete,CancellationToken ct)
    {
        var existing=await db.GuideProgress.FindAsync([userId,guideId,item],ct);
        if(existing is null) db.GuideProgress.Add(new GuideProgress { UserId=userId,GuideId=guideId,Item=item,Completed=complete });
        else existing.Completed=complete;
        await db.SaveChangesAsync(ct);
    }
    public async Task<PagedResult<ScholarshipDto>> AdminScholarships(int page, int size, CancellationToken ct, string? coordinatorId = null)
    {
        var q = db.Scholarships.AsNoTracking();
        if (coordinatorId is not null) q = q.Where(s => s.CoordinatorId == coordinatorId);
        var total = await q.CountAsync(ct);
        var rows = await q.OrderByDescending(s => s.LastUpdatedAtUtc).Skip((page-1)*size).Take(size).ToListAsync(ct);
        return new(rows.Select(ToDto).ToList(), page, size, total);
    }
    public async Task<ScholarshipDto> CreateScholarship(ScholarshipInput input, string actorId, CancellationToken ct)
    {
        var s = Scholarship.Create(input.Name, input.Provider, input.ProviderKey, input.Type, input.Audience,
            input.Description, input.OfficialUrl, input.DeadlineAt, input.EligibilityToConfirm, input.Requirements,
            false, input.BenefitAmount, input.BenefitDuration, input.ReturnService, input.ApplicationSteps);
        s.AssignCoordinator(actorId);
        s.SetRegion(input.Region);
        db.Scholarships.Add(s); await Log(actorId,"scholarship.created",s.Id.ToString(),ct);
        await db.SaveChangesAsync(ct); return ToDto(s);
    }
    public async Task<ScholarshipDto?> EditScholarship(Guid id, ScholarshipInput input, string actorId, CancellationToken ct)
    {
        var s = await db.Scholarships.FindAsync([id],ct); if (s is null) return null;
        if (s.CoordinatorId != actorId) throw new UnauthorizedAccessException("Only the assigned coordinator can edit this scholarship.");
        s.Edit(input.Name,input.Provider,input.ProviderKey,input.Type,input.Audience,input.Description,input.OfficialUrl,
            input.DeadlineAt,input.EligibilityToConfirm,input.Requirements,
            input.BenefitAmount,input.BenefitDuration,input.ReturnService,input.ApplicationSteps);
        s.SetRegion(input.Region);
        await Log(actorId,"scholarship.edited",s.Id.ToString(),ct); await db.SaveChangesAsync(ct); return ToDto(s);
    }
    public async Task<ScholarshipDto?> TransitionScholarship(Guid id, string action, string actorId, CancellationToken ct)
    {
        var s = await db.Scholarships.FindAsync([id],ct); if (s is null) return null;
        if (s.CoordinatorId != actorId) throw new UnauthorizedAccessException("Only the assigned coordinator can change this scholarship.");
        switch (action) { case "review": s.SubmitReview(); break; case "publish": s.VerifyAndPublish(actorId); break;
            case "archive": s.Archive(); break; default: throw new ArgumentException("Unknown transition."); }
        await Log(actorId,"scholarship."+action,s.Id.ToString(),ct); await db.SaveChangesAsync(ct); return ToDto(s);
    }
    public async Task<AnnouncementDto> PublishAnnouncement(AnnouncementInput input, string actorId, CancellationToken ct)
    {
        if (!Uri.TryCreate(input.OfficialUrl, UriKind.Absolute, out var uri) || uri.Scheme != "https")
            throw new ArgumentException("An HTTPS official source is required.");
        Guid? linkedScholarship=null;
        if (!string.IsNullOrWhiteSpace(input.ScholarshipId)) {
            if (!Guid.TryParse(input.ScholarshipId, out var candidate) ||
                !await db.Scholarships.AnyAsync(s=>s.Id==candidate,ct))
                throw new ArgumentException("Linked scholarship does not exist.");
            if (!await db.Scholarships.AnyAsync(s=>s.Id==candidate && s.CoordinatorId==actorId,ct))
                throw new UnauthorizedAccessException("Only the assigned coordinator can publish to this scholarship.");
            linkedScholarship=candidate;
        }
        var a = new Announcement { Title = input.Title.Trim(), Provider = input.Provider.Trim(), Category = input.Category,
            Summary = input.Summary.Trim(), Context = input.Context.Trim(), ToConfirm = input.ToConfirm,
            SuggestedActions = input.SuggestedActions, OfficialUrl = input.OfficialUrl,
            ScholarshipId = linkedScholarship,
            PublishedAtUtc = DateTimeOffset.UtcNow, VerifiedAtUtc = DateTimeOffset.UtcNow };
        db.Announcements.Add(a);
        if (linkedScholarship is not null) {
            var trackingUsers = await db.Tracking.AsNoTracking().Where(t=>t.ScholarshipId==linkedScholarship)
                .Select(t=>t.UserId).Distinct().ToListAsync(ct);
            foreach (var recipient in trackingUsers)
                db.Notifications.Add(new InAppNotification { UserId=recipient,
                    Title="Update to a tracked scholarship", Body=a.Title,
                    RelatedPath=$"/announcements?selected={linkedScholarship}" });
        }
        await Log(actorId,"announcement.published",a.Id.ToString(),ct);
        await db.SaveChangesAsync(ct); return ToDto(a);
    }
    public async Task<GuideDto> PublishGuide(GuideInput input, string actorId, CancellationToken ct)
    {
        var g = new Guide { Title=input.Title.Trim(),Category=input.Category,Summary=input.Summary.Trim(),Lead=input.Lead.Trim(),
            StepsJson=JsonSerializer.Serialize(input.Steps), Checklist=input.Checklist, SourceUrl=input.SourceUrl };
        db.Guides.Add(g); await Log(actorId,"guide.published",g.Id.ToString(),ct);
        await db.SaveChangesAsync(ct); return ToDto(g);
    }
    public async Task<IReadOnlyList<AuditLogEntry>> GetAudit(int page,int size,CancellationToken ct) =>
        await db.AuditLogs.AsNoTracking().OrderByDescending(a=>a.AtUtc).Skip((page-1)*size).Take(size).ToListAsync(ct);
    public async Task Audit(string actorId,string action,string resourceId,CancellationToken ct)
    { await Log(actorId,action,resourceId,ct); await db.SaveChangesAsync(ct); }
    private Task Log(string actorId,string action,string resourceId,CancellationToken ct)
    { db.AuditLogs.Add(new AuditLogEntry { ActorId=actorId,Action=action,ResourceId=resourceId }); return Task.CompletedTask; }
}
