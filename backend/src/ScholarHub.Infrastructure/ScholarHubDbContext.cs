using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using ScholarHub.Domain;

namespace ScholarHub.Infrastructure;

public sealed class AppUser : IdentityUser
{
    public bool IsActive { get; set; } = true;
    public string FirstName { get; set; } = "";
    public string LastName { get; set; } = "";
    // Only a salted password hash of the six-digit challenge is persisted.
    public string? EmailPinHash { get; set; }
    public DateTimeOffset? EmailPinExpiresAtUtc { get; set; }
    public DateTimeOffset? EmailPinLastSentAtUtc { get; set; }
    public int EmailPinFailedAttempts { get; set; }
}
public sealed class SystemSettings
{
    public int Id { get; set; } = 1;
    public bool StudentRegistrationOpen { get; set; } = true;
    public bool ReminderEmailsEnabled { get; set; } = true;
    public DateTimeOffset UpdatedAtUtc { get; set; } = DateTimeOffset.UtcNow;
}
public sealed class ScholarHubDbContext(DbContextOptions<ScholarHubDbContext> options)
    : IdentityDbContext<AppUser>(options), IDataProtectionKeyContext
{
    public DbSet<DataProtectionKey> DataProtectionKeys => Set<DataProtectionKey>();
    public DbSet<SystemSettings> SystemSettings => Set<SystemSettings>();
    public DbSet<ReminderDispatch> ReminderDispatches => Set<ReminderDispatch>();
    public DbSet<Scholarship> Scholarships => Set<Scholarship>();
    public DbSet<AnnouncementLike> AnnouncementLikes => Set<AnnouncementLike>();
    public DbSet<Announcement> Announcements => Set<Announcement>();
    public DbSet<Guide> Guides => Set<Guide>();
    public DbSet<TrackedScholarship> Tracking => Set<TrackedScholarship>();
    public DbSet<StudentProfile> Profiles => Set<StudentProfile>();
    public DbSet<GuideProgress> GuideProgress => Set<GuideProgress>();
    public DbSet<RequirementProgress> RequirementProgress => Set<RequirementProgress>();
    public DbSet<AuditLogEntry> AuditLogs => Set<AuditLogEntry>();
    public DbSet<InquiryMessage> InquiryMessages => Set<InquiryMessage>();
    public DbSet<StudentQuestion> StudentQuestions => Set<StudentQuestion>();
    public DbSet<InAppNotification> Notifications => Set<InAppNotification>();

    protected override void OnModelCreating(ModelBuilder b)
    {
        base.OnModelCreating(b);
        b.Entity<SystemSettings>(e => { e.HasKey(x => x.Id); e.Property(x => x.StudentRegistrationOpen).HasDefaultValue(true); e.Property(x => x.ReminderEmailsEnabled).HasDefaultValue(true); });
        b.Entity<AppUser>(e => {
            e.Property(u => u.IsActive).HasDefaultValue(true);
            e.Property(u => u.FirstName).HasMaxLength(64).IsRequired();
            e.Property(u => u.LastName).HasMaxLength(64).IsRequired();
            e.Property(u => u.EmailPinHash).HasMaxLength(512);
        });
        b.Entity<Scholarship>(e => {
            e.HasKey(s => s.Id);
            e.Property(s => s.Name).HasMaxLength(180).IsRequired();
            e.Property(s => s.Provider).HasMaxLength(120).IsRequired();
            e.Property(s => s.ProviderKey).HasMaxLength(30);
            e.Property(s => s.OfficialUrl).HasMaxLength(2048);
            e.Property(s => s.Description).HasMaxLength(5000);
            e.HasIndex(s => new { s.Status, s.DeadlineAtUtc });
            e.HasIndex(s => s.ProviderKey);
            e.Property(s => s.Region).HasMaxLength(80).HasDefaultValue("Nationwide");
            e.Property(s => s.CoordinatorId).HasMaxLength(450);
            e.HasOne<AppUser>().WithMany().HasForeignKey(s => s.CoordinatorId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(s => s.CoordinatorId);
            e.Property(s => s.ProgramCode).HasMaxLength(30);
            e.HasIndex(s => s.ProgramCode).IsUnique();
        });
        b.Entity<Announcement>(e => { e.HasKey(x => x.Id); e.Property(x => x.Title).HasMaxLength(200); e.Property(x => x.OfficialUrl).HasMaxLength(2048); e.HasIndex(x=>new {x.ScholarshipId,x.PublishedAtUtc,x.Id}); });
        b.Entity<AnnouncementLike>(e=>{
            e.HasKey(x=>new {x.AnnouncementId,x.UserId});
            e.Property(x=>x.CreatedAtUtc).HasDefaultValueSql("now()");
            e.HasOne<Announcement>().WithMany().HasForeignKey(x=>x.AnnouncementId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne<AppUser>().WithMany().HasForeignKey(x=>x.UserId).OnDelete(DeleteBehavior.Cascade);
        });
        b.Entity<Guide>(e => { e.HasKey(x => x.Id); e.Property(x => x.Title).HasMaxLength(200); });
        b.Entity<TrackedScholarship>(e => { e.HasKey(x => new { x.UserId, x.ScholarshipId }); e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade); e.HasOne<Scholarship>().WithMany().HasForeignKey(x => x.ScholarshipId).OnDelete(DeleteBehavior.Cascade); });
        b.Entity<StudentProfile>(e => { e.HasKey(x => x.UserId); e.HasOne<AppUser>().WithOne().HasForeignKey<StudentProfile>(x => x.UserId).OnDelete(DeleteBehavior.Cascade); });
        b.Entity<RequirementProgress>(e => { e.HasKey(x => new { x.UserId, x.ScholarshipId, x.Requirement }); e.Property(x => x.Requirement).HasMaxLength(300); e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade); });
        b.Entity<GuideProgress>(e => { e.HasKey(x=>new { x.UserId,x.GuideId,x.Item }); e.Property(x=>x.Item).HasMaxLength(300); e.HasOne<AppUser>().WithMany().HasForeignKey(x=>x.UserId).OnDelete(DeleteBehavior.Cascade); e.HasOne<Guide>().WithMany().HasForeignKey(x=>x.GuideId).OnDelete(DeleteBehavior.Cascade); });
        b.Entity<ReminderDispatch>(e => { e.HasKey(x=>x.Id); e.HasIndex(x=>new { x.UserId,x.ScholarshipId,x.DaysBefore,x.DeadlineAtUtc }).IsUnique(); });
        b.Entity<StudentQuestion>(e => {
            e.Property(x => x.Status).IsConcurrencyToken();
            e.HasKey(x => x.Id); e.Property(x => x.Subject).HasMaxLength(160);
            e.Property(x => x.Message).HasMaxLength(2000); e.Property(x => x.Reply).HasMaxLength(2000);
            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.StudentId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne<Scholarship>().WithMany().HasForeignKey(x => x.ScholarshipId).OnDelete(DeleteBehavior.Restrict);
            e.HasIndex(x => new { x.Status, x.CreatedAtUtc });
        });
        b.Entity<InquiryMessage>(e => {
            e.HasKey(x => x.Id); e.Property(x => x.Body).HasMaxLength(2000).IsRequired();
            e.HasOne<StudentQuestion>().WithMany().HasForeignKey(x => x.QuestionId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.AuthorId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(x => new { x.QuestionId, x.CreatedAtUtc, x.Id });
        });
        b.Entity<InAppNotification>(e => {
            e.HasKey(x => x.Id); e.Property(x => x.Title).HasMaxLength(160);
            e.Property(x => x.Body).HasMaxLength(500); e.Property(x => x.RelatedPath).HasMaxLength(256);
            e.HasOne<AppUser>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
            e.HasIndex(x => new { x.UserId, x.ReadAtUtc, x.CreatedAtUtc });
            e.HasIndex(x => new { x.EmailPending, x.CreatedAtUtc });
        });
        b.Entity<AuditLogEntry>(e => { e.HasKey(x => x.Id); e.Property(x => x.Action).HasMaxLength(100); e.Property(x => x.ResourceId).HasMaxLength(200); e.HasIndex(x => x.AtUtc); });
    }
}
