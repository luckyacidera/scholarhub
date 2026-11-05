using System.Security.Claims;
using System.Text;
using FluentValidation;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using ScholarHub.Application;
using ScholarHub.Infrastructure;

public sealed record DeleteQuestionsInput(Guid[] Ids);

public static class OperationsEndpoints
{
    private static string Id(ClaimsPrincipal principal) => principal.FindFirstValue(ClaimTypes.NameIdentifier)!;
    public static void MapOperations(this RouteGroupBuilder api)
    {
        api.MapGet("/scholarships/{id:guid}/announcements",
            (Guid id,int? page,int? pageSize,IOperationsRepository repo,IHostEnvironment env,CancellationToken ct) =>
                repo.ScholarshipAnnouncements(id,page??1,pageSize??10,env.IsDevelopment(),ct)).AllowAnonymous();
        var student=api.MapGroup("").RequireAuthorization("StudentOnly");
        student.MapGet("/dashboard",(ClaimsPrincipal user,IOperationsRepository repository,CancellationToken ct) =>
            repository.StudentDashboard(Id(user),ct));
        student.MapGet("/notifications",(int? page,int? pageSize,ClaimsPrincipal user,IOperationsRepository repo,CancellationToken ct) =>
            repo.Notifications(Id(user),page??1,pageSize??10,ct));
        student.MapGet("/notifications/unread-count",(ClaimsPrincipal user,IOperationsRepository repo,CancellationToken ct) =>
            repo.UnreadCount(Id(user),ct));
        student.MapPut("/notifications/{id:guid}/read",async (Guid id,ClaimsPrincipal user,IOperationsRepository repo,CancellationToken ct) =>
            await repo.MarkRead(Id(user),id,ct)?Results.NoContent():Results.NotFound());
        student.MapPost("/questions/batch-delete", (DeleteQuestionsInput input, ClaimsPrincipal user, ScholarHubDbContext db, CancellationToken ct) => DeleteQuestions(input, user, db, false, ct));
        InquiryMessageEndpoints.Map(student, false);
        student.MapGet("/questions",async (string? status,int? page,int? pageSize,ClaimsPrincipal user,IOperationsRepository repo,CancellationToken ct) =>
            status is not (null or "all" or "pending" or "answered") ? Results.BadRequest() :
                Results.Ok(await repo.StudentQuestions(Id(user),status,page??1,pageSize??10,ct)));
        student.MapGet("/questions/counts",(ClaimsPrincipal user,IOperationsRepository repo,CancellationToken ct) =>
            repo.StudentQuestionCounts(Id(user),ct));
        student.MapGet("/questions/{id:guid}",async (Guid id,ClaimsPrincipal user,ScholarHubDbContext db,CancellationToken ct)=> {
            var owner=Id(user);
            var question=await db.StudentQuestions.AsNoTracking().Where(q=>q.Id==id && q.StudentId==owner)
                .Select(q=>new QuestionDto(q.Id.ToString(),q.ScholarshipId.ToString(),q.Subject,q.Message,q.Status.ToString(),q.Reply,q.CreatedAtUtc,q.RepliedAtUtc,
                    db.Scholarships.Where(s=>s.Id==q.ScholarshipId).Select(s=>s.Name).FirstOrDefault() ?? "Scholarship unavailable")).SingleOrDefaultAsync(ct);
            return question is null?Results.NotFound():Results.Ok(question);
        });
        student.MapPost("/questions",async (QuestionInput input,ClaimsPrincipal user,IOperationsRepository repo,RealtimePublisher realtime,
            IValidator<QuestionInput> validator,CancellationToken ct) => {
            var check=await validator.ValidateAsync(input,ct);
            if(!check.IsValid)return Results.ValidationProblem(check.Errors.GroupBy(e=>e.PropertyName)
                .ToDictionary(g=>g.Key,g=>g.Select(e=>e.ErrorMessage).ToArray()));
            var item=await repo.AskQuestion(Id(user),input,ct);
            if (item is not null) _ = realtime.InquiryChanged(Guid.Parse(item.Id), CancellationToken.None);
            return item is null?Results.NotFound():Results.Created($"/api/questions/{item.Id}",item);
        }).RequireRateLimiting("auth");

        var osas=api.MapGroup("/osas").RequireAuthorization("OsasOnly");
        osas.MapGet("/overview",(ClaimsPrincipal user,IOperationsRepository repo,CancellationToken ct)=>repo.OfficerOverview(Id(user),ct));
        osas.MapPost("/questions/batch-delete", (DeleteQuestionsInput input, ClaimsPrincipal user, ScholarHubDbContext db, CancellationToken ct) => DeleteQuestions(input, user, db, true, ct));
        InquiryMessageEndpoints.Map(osas, true);
        osas.MapGet("/questions",(string? status,int? page,int? pageSize,ClaimsPrincipal user,IOperationsRepository repo,CancellationToken ct)=>
            repo.OfficerQuestions(Id(user),status,page??1,pageSize??10,ct));
        osas.MapGet("/questions/{id:guid}",async (Guid id,ClaimsPrincipal user,ScholarHubDbContext db,CancellationToken ct)=> {
            var officerId=Id(user);
            var question=await db.StudentQuestions.AsNoTracking().Where(q=>q.Id==id && db.Scholarships.Any(s => s.Id == q.ScholarshipId && s.CoordinatorId == officerId))
                .Select(q=>new QuestionDto(q.Id.ToString(),q.ScholarshipId.ToString(),q.Subject,q.Message,q.Status.ToString(),q.Reply,q.CreatedAtUtc,q.RepliedAtUtc,
                    db.Scholarships.Where(s=>s.Id==q.ScholarshipId).Select(s=>s.Name).FirstOrDefault() ?? "Scholarship unavailable")).SingleOrDefaultAsync(ct);
            return question is null?Results.NotFound():Results.Ok(question);
        });
        osas.MapPost("/questions/{id:guid}/reply",async (Guid id,QuestionReplyInput input,ClaimsPrincipal user,IOperationsRepository repo,ScholarHubDbContext db,RealtimePublisher realtime,
            IValidator<QuestionReplyInput> validator,CancellationToken ct)=>{
            var check=await validator.ValidateAsync(input,ct);
            if(!check.IsValid)return Results.ValidationProblem(check.Errors.GroupBy(e=>e.PropertyName)
                .ToDictionary(g=>g.Key,g=>g.Select(e=>e.ErrorMessage).ToArray()));
            try {
                if (!await repo.ReplyToQuestion(id,Id(user),input.Reply,ct)) return Results.NotFound();
                var studentId = await db.StudentQuestions.AsNoTracking().Where(q => q.Id == id).Select(q => q.StudentId).SingleAsync(ct);
                _ = realtime.NotificationChanged(studentId, CancellationToken.None);
                _ = realtime.InquiryChanged(id, CancellationToken.None);
                return Results.NoContent();
            }
            catch(DbUpdateConcurrencyException){return Results.Conflict(new { message="Another officer already answered this question. Refresh to view the reply." });}
            catch(InvalidOperationException){return Results.Conflict(new { message="This question has already been answered." });}
        });
        osas.MapGet("/announcements/manage",(int? page,int? pageSize,ClaimsPrincipal user,IOperationsRepository repo,CancellationToken ct)=>
            repo.OfficerAnnouncements(Id(user),page??1,pageSize??10,ct));
        osas.MapGet("/announcements/{id:guid}", async (Guid id,ClaimsPrincipal user,ScholarHubDbContext db,CancellationToken ct) => {
            var actor=Id(user);
            var item=await db.Announcements.AsNoTracking().Where(a=>a.Id==id && a.ScholarshipId!=null && db.Scholarships.Any(s=>s.Id==a.ScholarshipId && s.CoordinatorId==actor))
                .Select(a=>new {a.Id,a.Title,a.Provider,a.Category,a.Summary,a.Context,a.OfficialUrl,a.ScholarshipId,a.ToConfirm,a.SuggestedActions}).SingleOrDefaultAsync(ct);
            return item is null?Results.NotFound():Results.Ok(item);
        });
        osas.MapPut("/announcements/{id:guid}",async (Guid id,AnnouncementInput input,ClaimsPrincipal user,
            IOperationsRepository repo,IValidator<AnnouncementInput> validator,CancellationToken ct)=>{
            var validation=await validator.ValidateAsync(input,ct);
            if(!validation.IsValid)return Results.ValidationProblem(validation.Errors.GroupBy(x=>x.PropertyName)
                .ToDictionary(x=>x.Key,x=>x.Select(e=>e.ErrorMessage).ToArray()));
            try { var notice=await repo.EditAnnouncement(id,input,Id(user),ct);
                return notice is null?Results.NotFound():Results.Ok(notice); }
            catch(ArgumentException e){return Results.Problem(statusCode:400,title:e.Message);}
            catch(UnauthorizedAccessException){return Results.Forbid();}
        });
        osas.MapDelete("/announcements/{id:guid}",async (Guid id,ClaimsPrincipal user,IOperationsRepository repo,CancellationToken ct)=>{
            try{return await repo.DeleteAnnouncement(id,Id(user),ct)?Results.NoContent():Results.NotFound();}
            catch(UnauthorizedAccessException){return Results.Forbid();}
        });
        var admin=api.MapGroup("/admin").RequireAuthorization("AdminOnly");
        InquiryMessageEndpoints.Map(admin, true, true);
        admin.MapGet("/questions",(string? status,int? page,int? pageSize,IOperationsRepository repo,CancellationToken ct)=>
            repo.OfficerQuestions(null,status,page??1,pageSize??10,ct));
        admin.MapGet("/questions/{id:guid}",async (Guid id,ScholarHubDbContext db,CancellationToken ct)=> {
            var question=await db.StudentQuestions.AsNoTracking().Where(q=>q.Id==id)
                .Select(q=>new QuestionDto(q.Id.ToString(),q.ScholarshipId.ToString(),q.Subject,q.Message,q.Status.ToString(),q.Reply,q.CreatedAtUtc,q.RepliedAtUtc,
                    db.Scholarships.Where(s=>s.Id==q.ScholarshipId).Select(s=>s.Name).FirstOrDefault() ?? "Scholarship unavailable")).SingleOrDefaultAsync(ct);
            return question is null?Results.NotFound():Results.Ok(question);
        });
        admin.MapPost("/questions/batch-delete", (DeleteQuestionsInput input, ClaimsPrincipal user, ScholarHubDbContext db, CancellationToken ct) => DeleteQuestions(input, user, db, true, ct, true));
        admin.MapGet("/overview",(IOperationsRepository repo,CancellationToken ct)=>repo.AdminOverview(ct));
        admin.MapGet("/audit/paged",(int? page,int? pageSize,IOperationsRepository repo,CancellationToken ct)=>
            repo.AdminAudit(page??1,pageSize??10,ct));
        admin.MapGet("/audit/export",(ScholarHubDbContext db,CancellationToken ct) => Results.Stream(async output => {
            await using var writer=new StreamWriter(output,new UTF8Encoding(false),leaveOpen:true);
            await writer.WriteLineAsync("id,time_utc,actor_id,action,resource_id");
            static string Csv(object? value) => "\""+(value?.ToString()??"").Replace("\"","\"\"",StringComparison.Ordinal)+"\"";
            await foreach(var entry in db.AuditLogs.AsNoTracking().OrderBy(x=>x.AtUtc).AsAsyncEnumerable().WithCancellation(ct))
                await writer.WriteLineAsync(string.Join(",",Csv(entry.Id),Csv(entry.AtUtc.ToString("O")),Csv(entry.ActorId),Csv(entry.Action),Csv(entry.ResourceId)));
            await writer.FlushAsync(ct);
        },"text/csv","scholarhub-audit-log.csv"));
    }
    private static async Task<IResult> DeleteQuestions(DeleteQuestionsInput input, ClaimsPrincipal user,
        ScholarHubDbContext db, bool officer, CancellationToken ct, bool admin = false)
    {
        if (input.Ids is null || input.Ids.Length is < 1 or > 100 || input.Ids.Any(id => id == Guid.Empty))
            return Results.BadRequest(new { message = "Select between 1 and 100 inquiries." });
        var ids = input.Ids.Distinct().ToArray();
        var actor = Id(user);
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        var query = db.StudentQuestions.Where(q => ids.Contains(q.Id) && (admin || (officer
            ? db.Scholarships.Any(s => s.Id == q.ScholarshipId && s.CoordinatorId == actor)
            : q.StudentId == actor)));
        // A mixed unauthorized batch must not delete even one authorized inquiry.
        if (await query.CountAsync(ct) != ids.Length) return Results.NotFound();
        var removed = await query.ExecuteDeleteAsync(ct);
        if (removed != ids.Length) return Results.Conflict(new { message = "An inquiry changed. Refresh and retry." });
        foreach (var id in ids) db.AuditLogs.Add(new ScholarHub.Domain.AuditLogEntry {
            ActorId = actor, Action = "question.deleted", ResourceId = id.ToString()
        });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return Results.NoContent();
    }

}
