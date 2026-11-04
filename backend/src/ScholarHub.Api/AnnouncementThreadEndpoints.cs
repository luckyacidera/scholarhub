using System.Security.Claims;
using Microsoft.EntityFrameworkCore;
using ScholarHub.Application;
using ScholarHub.Domain;
using ScholarHub.Infrastructure;

public sealed record AnnouncementThreadDto(string Id,string Name,DateTimeOffset? ApplicationsOpenAt,DateTimeOffset? DeadlineAt,int AnnouncementCount,string? LatestTitle,DateTimeOffset? LatestPublishedAt)
{
    public AnnouncementThreadDto():this("","",null,null,0,null,null) {}
    public bool IsTracked { get; init; }
}
public sealed record AnnouncementMessageDto(string Id,string Title,string Provider,string Body,string OfficialUrl,DateTimeOffset PublishedAt,int LikeCount,bool LikedByMe);
public sealed record AnnouncementLikeInput(bool Liked);

public static class AnnouncementThreadEndpoints
{
    private static string Pattern(string text) => "%"+text.Trim().Replace("\\","\\\\").Replace("%","\\%").Replace("_","\\_")+"%";
    private static IQueryable<Announcement> Published(ScholarHubDbContext db) => db.Announcements.AsNoTracking().Where(a=>!a.IsSample && a.PublishedAtUtc!=null &&
        (a.ScholarshipId==null || db.Scholarships.Any(s=>s.Id==a.ScholarshipId && s.Status==PublicationStatus.Published && !s.IsSample)));
    private static IQueryable<AnnouncementThreadDto> Channels(ScholarHubDbContext db,string? search=null,string? account=null)
    {
        var scholarships=db.Scholarships.AsNoTracking().Where(s=>s.Status==PublicationStatus.Published && !s.IsSample);
        if(!string.IsNullOrWhiteSpace(search)) {
            var term=Pattern(search);
            scholarships=scholarships.Where(s=>EF.Functions.ILike(s.Name,term,"\\") || EF.Functions.ILike(s.Provider,term,"\\") ||
                db.Announcements.Any(a=>a.ScholarshipId==s.Id && !a.IsSample && a.PublishedAtUtc!=null &&
                    (EF.Functions.ILike(a.Title,term,"\\") || EF.Functions.ILike(a.Context,term,"\\"))));
        }
        return scholarships.Select(s=>new AnnouncementThreadDto {
            Id=s.Id.ToString(),Name=s.Name,ApplicationsOpenAt=s.ApplicationsOpenAtUtc,DeadlineAt=s.DeadlineAtUtc,
            IsTracked=account!=null && db.Tracking.Any(t=>t.UserId==account && t.ScholarshipId==s.Id),
            AnnouncementCount=db.Announcements.Count(a=>a.ScholarshipId==s.Id && !a.IsSample && a.PublishedAtUtc!=null),
            LatestTitle=db.Announcements.Where(a=>a.ScholarshipId==s.Id && !a.IsSample && a.PublishedAtUtc!=null).OrderByDescending(a=>a.PublishedAtUtc).ThenByDescending(a=>a.Id).Select(a=>a.Title).FirstOrDefault(),
            LatestPublishedAt=db.Announcements.Where(a=>a.ScholarshipId==s.Id && !a.IsSample && a.PublishedAtUtc!=null).Max(a=>a.PublishedAtUtc)
        });
    }
    private static async Task<AnnouncementThreadDto?> Find(string id,ScholarHubDbContext db,CancellationToken ct)
    {
        if(id!="general") return Guid.TryParse(id,out var key)? await Channels(db).SingleOrDefaultAsync(s=>s.Id==key.ToString(),ct):null;
        var notices=Published(db).Where(a=>a.ScholarshipId==null);
        var count=await notices.CountAsync(ct);if(count==0)return null;
        var latest=await notices.OrderByDescending(a=>a.PublishedAtUtc).ThenByDescending(a=>a.Id).FirstOrDefaultAsync(ct);
        if(latest is null)return null;
        return new("general","General announcements",null,null,count,latest.Title,latest.PublishedAtUtc);
    }
    public static void MapAnnouncementThreads(this RouteGroupBuilder api)
    {
        api.MapGet("/announcement-threads",async (string? search,int? page,int? pageSize,ClaimsPrincipal user,HttpContext http,ScholarHubDbContext db,CancellationToken ct)=>{
            http.Response.Headers.CacheControl="private, no-store";
            if(search?.Length>100)return Results.Problem(statusCode:400,title:"Search must contain at most 100 characters.");
            var number=Math.Clamp(page??1,1,10000);var size=Math.Clamp(pageSize??20,1,50);
            var general=await Find("general",db,ct);
            if(general is not null && !string.IsNullOrWhiteSpace(search)) {
                var pattern=Pattern(search);
                if(!general.Name.Contains(search.Trim(),StringComparison.OrdinalIgnoreCase) && !await Published(db).AnyAsync(a=>a.ScholarshipId==null && (EF.Functions.ILike(a.Title,pattern,"\\") || EF.Functions.ILike(a.Context,pattern,"\\")),ct)) general=null;
            }
            var account=user.FindFirstValue(ClaimTypes.NameIdentifier);
            var query=Channels(db,search,account);var count=await query.CountAsync(ct)+(general is null?0:1);
            var offset=Math.Max(0,(number-1)*size-(general is null?0:1));var take=size-(number==1&&general is not null?1:0);
            var items=await query.OrderByDescending(s=>s.IsTracked).ThenBy(s=>s.LatestPublishedAt==null).ThenByDescending(s=>s.LatestPublishedAt).ThenBy(s=>s.Name).ThenBy(s=>s.Id).Skip(offset).Take(take).ToListAsync(ct);
            if(number==1&&general is not null)items.Insert(0,general);
            return Results.Ok(new PagedResult<AnnouncementThreadDto>(items,number,size,count));
        }).AllowAnonymous();
        api.MapGet("/announcement-threads/{id}",async (string id,ScholarHubDbContext db,CancellationToken ct)=>
            await Find(id,db,ct) is {} thread?Results.Ok(thread):Results.NotFound()).AllowAnonymous();
        api.MapGet("/announcement-threads/{id}/messages",async (string id,string? search,int? page,int? pageSize,ClaimsPrincipal user,HttpContext http,ScholarHubDbContext db,CancellationToken ct)=>{
            http.Response.Headers.CacheControl="no-store";
            if(search?.Length>100)return Results.Problem(statusCode:400,title:"Search must contain at most 100 characters.");
            if(await Find(id,db,ct) is null)return Results.NotFound();
            var query=Published(db);query=id=="general"?query.Where(a=>a.ScholarshipId==null):query.Where(a=>a.ScholarshipId==Guid.Parse(id));
            if(!string.IsNullOrWhiteSpace(search)) {var term=Pattern(search);query=query.Where(a=>EF.Functions.ILike(a.Title,term,"\\") || EF.Functions.ILike(a.Context,term,"\\") || EF.Functions.ILike(a.Summary,term,"\\"));}
            var number=Math.Clamp(page??1,1,10000);var size=Math.Clamp(pageSize??20,1,50);var count=await query.CountAsync(ct);
            var account=user.FindFirstValue(ClaimTypes.NameIdentifier);
            var items=await query.OrderByDescending(a=>a.PublishedAtUtc).ThenByDescending(a=>a.Id).Skip((number-1)*size).Take(size)
                .Select(a=>new AnnouncementMessageDto(a.Id.ToString(),a.Title,a.Provider,a.Context.Length>0?a.Context:a.Summary,a.OfficialUrl,a.PublishedAtUtc!.Value,
                    db.AnnouncementLikes.Count(l=>l.AnnouncementId==a.Id),account!=null && db.AnnouncementLikes.Any(l=>l.AnnouncementId==a.Id&&l.UserId==account))).ToListAsync(ct);
            return Results.Ok(new PagedResult<AnnouncementMessageDto>(items,number,size,count));
        }).AllowAnonymous();
        api.MapPut("/announcements/{id:guid}/like",async (Guid id,AnnouncementLikeInput input,ClaimsPrincipal user,ScholarHubDbContext db,CancellationToken ct)=>{
            if(!await Published(db).AnyAsync(a=>a.Id==id,ct))return Results.NotFound();
            var account=user.FindFirstValue(ClaimTypes.NameIdentifier)!;
            if(input.Liked)await db.Database.ExecuteSqlInterpolatedAsync($"""
                INSERT INTO "AnnouncementLikes" ("AnnouncementId","UserId") VALUES ({id},{account}) ON CONFLICT ("AnnouncementId","UserId") DO NOTHING
                """,ct);
            else await db.AnnouncementLikes.Where(l=>l.AnnouncementId==id&&l.UserId==account).ExecuteDeleteAsync(ct);
            return Results.Ok(new {likeCount=await db.AnnouncementLikes.CountAsync(l=>l.AnnouncementId==id,ct),likedByMe=await db.AnnouncementLikes.AnyAsync(l=>l.AnnouncementId==id&&l.UserId==account,ct)});
        }).RequireAuthorization().RequireRateLimiting("reactions");
    }
}
