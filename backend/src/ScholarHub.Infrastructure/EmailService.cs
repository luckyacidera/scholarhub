using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.EntityFrameworkCore;
using MimeKit;
using ScholarHub.Domain;

namespace ScholarHub.Infrastructure;

public interface IEmailDelivery
{
    Task Send(string recipient,string subject,string body,CancellationToken cancellationToken,string? htmlBody = null);
}

public sealed class SmtpEmailDelivery(IConfiguration configuration,IHostEnvironment environment) : IEmailDelivery
{
    public async Task Send(string recipient,string subject,string body,CancellationToken cancellationToken,string? htmlBody = null)
    {
        if (!configuration.GetValue<bool>("Email:Enabled")) throw new InvalidOperationException("Email sending is not configured.");
        var host=configuration["Email:Host"] ?? throw new InvalidOperationException("SMTP host is required.");
        var sender=configuration["Email:Sender"] ?? throw new InvalidOperationException("SMTP sender is required.");
        var startTls=configuration.GetValue("Email:UseStartTls",true);
        if (!environment.IsDevelopment() && !startTls) throw new InvalidOperationException("TLS is required for production SMTP.");
        var message=new MimeMessage(); message.From.Add(MailboxAddress.Parse(sender)); message.To.Add(MailboxAddress.Parse(recipient));
        message.Subject=subject;
        message.Body=htmlBody is null
            ? new TextPart("plain") { Text=body }
            : new BodyBuilder { TextBody=body, HtmlBody=htmlBody }.ToMessageBody();
        using var client=new SmtpClient();
        await client.ConnectAsync(host,configuration.GetValue("Email:Port",587),
            startTls ? SecureSocketOptions.StartTls : SecureSocketOptions.None,cancellationToken);
        var username=configuration["Email:Username"];
        if (!string.IsNullOrEmpty(username)) await client.AuthenticateAsync(username,configuration["Email:Password"] ?? "",cancellationToken);
        await client.SendAsync(message,cancellationToken);
        await client.DisconnectAsync(true,cancellationToken);
    }
}

public sealed class ReminderDispatch
{
    public long Id { get; set; }
    public string UserId { get; set; } = "";
    public Guid ScholarshipId { get; set; }
    public int DaysBefore { get; set; }
    public DateTimeOffset DeadlineAtUtc { get; set; }
    public DateTimeOffset SentAtUtc { get; set; } = DateTimeOffset.UtcNow;
}

public sealed class ReminderService(IServiceScopeFactory scopes,IConfiguration config,ILogger<ReminderService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken token)
    {
        using var timer=new PeriodicTimer(TimeSpan.FromMinutes(1));
        while (!token.IsCancellationRequested)
        {
            try { await Dispatch(token); }
            catch (OperationCanceledException) when (token.IsCancellationRequested) { break; }
            catch (Exception error) { logger.LogError(error,"Reminder dispatch failed."); }
            try { if (!await timer.WaitForNextTickAsync(token)) break; }
            catch (OperationCanceledException) when (token.IsCancellationRequested) { break; }
        }
    }
    public async Task Dispatch(CancellationToken ct)
    {
        if (!config.GetValue<bool>("Email:Enabled")) return;
        await using var scope=scopes.CreateAsyncScope();
        var db=scope.ServiceProvider.GetRequiredService<ScholarHubDbContext>();
        if (await db.SystemSettings.AsNoTracking().AnyAsync(x=>x.Id==1 && !x.ReminderEmailsEnabled,ct)) return;
        var email=scope.ServiceProvider.GetRequiredService<IEmailDelivery>();
        // One dispatcher at a time across API instances. Pending rows survive transient SMTP failures.
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await db.Database.ExecuteSqlRawAsync("SELECT pg_advisory_xact_lock(73482061105)",ct);
        var now=DateTimeOffset.UtcNow;
        var today = TimeZoneInfo.ConvertTimeBySystemTimeZoneId(now,"Asia/Manila").Date;
        var todayStart = new DateTimeOffset(today,TimeSpan.FromHours(8)).ToUniversalTime();
        var horizon = todayStart.AddDays(8); var tomorrowEnd = todayStart.AddDays(2);
        var settingsUrl = ActivityEmailTemplate.AppLink(config["Site:PublicUrl"],"/app/profile?section=reminders");
        var due=await (from t in db.Tracking.AsNoTracking()
            join s in db.Scholarships.AsNoTracking() on t.ScholarshipId equals s.Id
            join p in db.Profiles.AsNoTracking() on t.UserId equals p.UserId
            join u in db.Users.AsNoTracking() on t.UserId equals u.Id
            where p.ReminderConsent && p.EmailForReminders != null && u.EmailConfirmed && u.IsActive &&
                u.Email != null && p.EmailForReminders.ToLower() == u.Email.ToLower() && t.Stage != TrackingStage.Submitted && t.Stage != TrackingStage.Waiting && t.Stage != TrackingStage.Approved &&
                s.Status == PublicationStatus.Published && !s.IsSample && s.DeadlineAtUtc != null && s.DeadlineAtUtc > now && s.DeadlineAtUtc < horizon &&
                !db.ReminderDispatches.Any(r=>r.UserId==t.UserId && r.ScholarshipId==s.Id && r.DeadlineAtUtc==s.DeadlineAtUtc && r.DaysBefore==(s.DeadlineAtUtc<tomorrowEnd?1:7))
            orderby s.DeadlineAtUtc, s.Id
            select new { t.UserId,t.ScholarshipId, s.Name, s.DeadlineAtUtc, s.DeadlineNote, p.EmailForReminders })
            .Take(200).ToListAsync(ct);
        foreach(var item in due)
        {
            var trigger=ActivityEmailTemplate.DaysUntil(item.DeadlineAtUtc!.Value,now)<=1?1:7;
            var link=ActivityEmailTemplate.AppLink(config["Site:PublicUrl"],$"/scholarships?selected={item.ScholarshipId}");
            var content=ActivityEmailTemplate.Deadline(item.Name,item.DeadlineAtUtc.Value,now,item.DeadlineNote,link,settingsUrl);
            try { await email.Send(item.EmailForReminders!,content.Subject,content.Text,ct,content.Html); }
            catch(Exception error) when (error is not OperationCanceledException) { logger.LogWarning(error,"Scholarship reminder email could not be delivered.");continue; }
            db.ReminderDispatches.Add(new ReminderDispatch { UserId=item.UserId,ScholarshipId=item.ScholarshipId,
                DaysBefore=trigger,DeadlineAtUtc=item.DeadlineAtUtc.Value });
            await db.SaveChangesAsync(ct);
        }
        var pending = await (from n in db.Notifications
            join p in db.Profiles.AsNoTracking() on n.UserId equals p.UserId
            join u in db.Users.AsNoTracking() on n.UserId equals u.Id
            where n.EmailPending && n.EmailSentAtUtc == null && p.ReminderConsent && p.EmailForReminders != null &&
                u.IsActive && u.EmailConfirmed && u.Email != null && p.EmailForReminders.ToLower() == u.Email.ToLower()
            orderby n.CreatedAtUtc, n.Id
            select new { Notice=n, p.EmailForReminders }).AsTracking().Take(100).ToListAsync(ct);
        foreach(var item in pending)
        {
            var path = item.Notice.RelatedPath ?? "";
            var idText = path.StartsWith("/app/questions/",StringComparison.Ordinal) ? path[15..] : "";
            if (!Guid.TryParse(idText,out var questionId)) { item.Notice.EmailPending=false;continue; }
            var inquiry=await (from q in db.StudentQuestions.AsNoTracking() join scholarship in db.Scholarships.AsNoTracking() on q.ScholarshipId equals scholarship.Id
                where q.Id==questionId && q.StudentId==item.Notice.UserId select new { q.Subject, scholarship.Name }).SingleOrDefaultAsync(ct);
            if(inquiry is null) { item.Notice.EmailPending=false;continue; }
            var content=ActivityEmailTemplate.Inquiry(inquiry.Name,inquiry.Subject,ActivityEmailTemplate.AppLink(config["Site:PublicUrl"],path),settingsUrl);
            try { await email.Send(item.EmailForReminders!,content.Subject,content.Text,ct,content.Html); }
            catch(Exception error) when (error is not OperationCanceledException) { logger.LogWarning(error,"Inquiry response email could not be delivered.");continue; }
            item.Notice.EmailSentAtUtc=DateTimeOffset.UtcNow;item.Notice.EmailPending=false;
            await db.SaveChangesAsync(ct);
        }
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
    }
}
