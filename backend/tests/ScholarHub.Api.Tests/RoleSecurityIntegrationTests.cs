using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;
using ScholarHub.Domain;
using ScholarHub.Infrastructure;
using Xunit;

namespace ScholarHub.Api.Tests;

public sealed class RoleSecurityIntegrationTests
{
    private const string Password = "TestOnly#LongPassword123";
    [Fact]
    public async Task PostgreSql_roles_accounts_sessions_inquiries_and_last_admin_are_enforced()
    {
        // Always creates a disposable LOCAL database. Never migrates or modifies the configured Supabase database.
        var root = DatabaseConnection.FindRoot(AppContext.BaseDirectory) ?? Directory.GetCurrentDirectory();
        var values = DatabaseConnection.ReadEnv(Path.Combine(root, ".env"));
        values["DATABASE_PROVIDER"] = "Local"; values.Remove("ConnectionStrings:Postgres");
        var local = new ConfigurationBuilder().AddInMemoryCollection(values).Build();
        var connection = Environment.GetEnvironmentVariable("SCHOLARHUB_TEST_POSTGRES") ?? DatabaseConnection.Resolve(local);
        var cs = new NpgsqlConnectionStringBuilder(connection);
        Assert.True(cs.Host is "127.0.0.1" or "localhost" or "::1", "Integration tests require local PostgreSQL.");
        cs.Database = "postgres";
        var database = "scholarhub_roles_test_" + Guid.NewGuid().ToString("N");
        await using var control = new NpgsqlConnection(cs.ConnectionString); await control.OpenAsync();
        await using (var create = new NpgsqlCommand($"CREATE DATABASE \"{database}\"", control)) await create.ExecuteNonQueryAsync();
        cs.Database = database;
        var previousConnection = Environment.GetEnvironmentVariable("ConnectionStrings__Postgres");
        var previousSeed = Environment.GetEnvironmentVariable("Development__CreateAndSeed");
        try
        {
            Environment.SetEnvironmentVariable("ConnectionStrings__Postgres", cs.ConnectionString);
            Environment.SetEnvironmentVariable("Development__CreateAndSeed", "false");
            await using (var db = new ScholarHubDbContext(new DbContextOptionsBuilder<ScholarHubDbContext>().UseNpgsql(cs.ConnectionString).Options)) await db.Database.MigrateAsync();
            await using var factory = new WebApplicationFactory<Program>().WithWebHostBuilder(builder => {
                builder.UseEnvironment("Development");
                builder.ConfigureAppConfiguration((_, config) => config.AddInMemoryCollection(new Dictionary<string,string?> { ["Email:Enabled"]="true", ["Site:PublicUrl"]="https://localhost" }));
                builder.ConfigureServices(services => services.AddScoped<IEmailDelivery, FakeEmail>());
            });
            using var anonymous = factory.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });
            var ids = new Dictionary<string,string>();
            using (var scope = factory.Services.CreateScope())
            {
                var roles = scope.ServiceProvider.GetRequiredService<RoleManager<IdentityRole>>();
                foreach (var role in AccountAdministration.Roles) Assert.True((await roles.CreateAsync(new IdentityRole(role))).Succeeded);
                var users = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>();
                foreach (var (name, role) in new[] { ("student", "Student"), ("student2", "Student"), ("officer", "Osas"), ("officer2", "Osas"), ("admin", "Admin"), ("admin2", "Admin") })
                {
                    var account = new AppUser { Email = name + "@example.invalid", UserName = name + "@example.invalid", FirstName = name, LastName = "Test", EmailConfirmed = true };
                    Assert.True((await users.CreateAsync(account, Password)).Succeeded);
                    Assert.True((await users.AddToRoleAsync(account, role)).Succeeded); ids[name] = account.Id;
                }
            }
            async Task<HttpClient> Login(string name)
            {
                var client = factory.CreateClient(new WebApplicationFactoryClientOptions { BaseAddress = new Uri("https://localhost"), AllowAutoRedirect = false });
                Assert.Equal(HttpStatusCode.OK, (await Send(client, HttpMethod.Post, "/api/auth/login", new { email = name + "@example.invalid", password = Password })).StatusCode);
                return client;
            }
            await SeedData.EnsureCatalog(factory.Services);
            await SeedData.EnsureCatalog(factory.Services);
            var pageIds=new List<string>();
            for(var number=1;number<=3;number++) {
                var catalogPage=await anonymous.GetFromJsonAsync<JsonElement>($"/api/scholarships?page={number}&pageSize=12");
                Assert.Equal(34,catalogPage.GetProperty("total").GetInt32());
                Assert.Equal(number<3?12:10,catalogPage.GetProperty("items").GetArrayLength());
                pageIds.AddRange(catalogPage.GetProperty("items").EnumerateArray().Select(x=>x.GetProperty("id").GetString()!));
            }
            Assert.Equal(34,pageIds.Distinct().Count());
            var foundationPage=await anonymous.GetFromJsonAsync<JsonElement>("/api/scholarships?provider=foundation&pageSize=50");
            Assert.True(foundationPage.GetProperty("total").GetInt32()>0);
            Assert.All(foundationPage.GetProperty("items").EnumerateArray(),x=>Assert.Equal("foundation",x.GetProperty("providerKey").GetString()));
            var stemPage=await anonymous.GetFromJsonAsync<JsonElement>("/api/scholarships?course=stem&pageSize=50");
            Assert.True(stemPage.GetProperty("total").GetInt32()>0);
            Assert.All(stemPage.GetProperty("items").EnumerateArray(),x=>Assert.True(
                x.GetProperty("audience").GetString()=="stem" ||
                x.GetProperty("name").GetString()!.Contains("science",StringComparison.OrdinalIgnoreCase) ||
                new[]{"engineering","technology"}.Any(word=>x.GetProperty("description").GetString()!.Contains(word,StringComparison.OrdinalIgnoreCase))));
            var graduatePage=await anonymous.GetFromJsonAsync<JsonElement>("/api/scholarships?year=graduate&pageSize=50");
            Assert.True(graduatePage.GetProperty("total").GetInt32()>0);
            Assert.All(graduatePage.GetProperty("items").EnumerateArray(),x=>Assert.True(
                new[]{"dost-asthrdp","dost-erdt"}.Contains(x.GetProperty("programCode").GetString()) ||
                x.GetProperty("name").GetString()!.Contains("graduate",StringComparison.OrdinalIgnoreCase)));
            var otherRegionPage=await anonymous.GetFromJsonAsync<JsonElement>("/api/scholarships?region=vi&pageSize=50");
            Assert.DoesNotContain(otherRegionPage.GetProperty("items").EnumerateArray(),x=>x.GetProperty("providerKey").GetString()=="university");
            var weekPage=await anonymous.GetFromJsonAsync<JsonElement>("/api/scholarships?deadline=week&pageSize=50");
            var manilaToday=DateTimeOffset.UtcNow.ToOffset(TimeSpan.FromHours(8)).Date;
            Assert.All(weekPage.GetProperty("items").EnumerateArray(),x=>{
                var due=x.GetProperty("deadlineAt").GetDateTimeOffset().ToOffset(TimeSpan.FromHours(8)).Date;
                Assert.InRange((due-manilaToday).Days,0,6);
            });
            var unconfirmedPage=await anonymous.GetFromJsonAsync<JsonElement>("/api/scholarships?deadline=unconfirmed&pageSize=50");
            Assert.All(unconfirmedPage.GetProperty("items").EnumerateArray(),x=>Assert.Equal(JsonValueKind.Null,x.GetProperty("deadlineAt").ValueKind));
            using var student = await Login("student"); using var student2 = await Login("student2"); using var officer = await Login("officer"); using var admin = await Login("admin"); using var admin2 = await Login("admin2");
            Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.PostAsync("/api/realtime/negotiate?negotiateVersion=1", null)).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await student.PostAsync("/api/realtime/negotiate?negotiateVersion=1", null)).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync("/api/admin/users")).StatusCode);
            foreach (var path in new[] { "/api/admin/users", "/api/admin/overview", "/api/admin/audit/paged", "/api/admin/settings", "/api/osas/scholarships", "/api/osas/questions", "/api/osas/announcements/manage" })
                Assert.Equal(HttpStatusCode.Forbidden, (await student.GetAsync(path)).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await officer.GetAsync("/api/admin/users")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await admin.GetAsync("/api/osas/scholarships")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await officer.GetAsync("/api/dashboard")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden,(await Send(student,HttpMethod.Put,"/api/admin/settings",new {studentRegistrationOpen=false,reminderEmailsEnabled=false})).StatusCode);
            Assert.Equal(HttpStatusCode.OK,(await Send(admin,HttpMethod.Put,"/api/admin/settings",new {studentRegistrationOpen=false,reminderEmailsEnabled=false})).StatusCode);
            var savedSettings=await admin.GetFromJsonAsync<JsonElement>("/api/admin/settings");
            Assert.False(savedSettings.GetProperty("studentRegistrationOpen").GetBoolean());
            Assert.False(savedSettings.GetProperty("reminderEmailsEnabled").GetBoolean());
            Assert.Equal(HttpStatusCode.OK,(await Send(admin,HttpMethod.Put,"/api/admin/settings",new {studentRegistrationOpen=true,reminderEmailsEnabled=true})).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await Send(student, HttpMethod.Put, $"/api/admin/users/{ids["student"]}/role", new { role="Admin" })).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await admin.PostAsJsonAsync($"/api/admin/users/{ids["student"]}/status",new {action="deactivate"})).StatusCode);
            Assert.Equal(HttpStatusCode.Conflict, (await Send(admin, HttpMethod.Delete, $"/api/admin/users/{ids["admin"]}")).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await Send(admin, HttpMethod.Put, $"/api/admin/users/{ids["student"]}/role", new {role="Root"})).StatusCode);
            Assert.Equal(HttpStatusCode.Conflict, (await Send(admin, HttpMethod.Put, $"/api/admin/users/{ids["officer"]}/role", new {role="Student"})).StatusCode);
            using (var scope=factory.Services.CreateScope()) {
                var db=scope.ServiceProvider.GetRequiredService<ScholarHubDbContext>();
                await db.Scholarships.Where(s=>s.CoordinatorId==ids["officer"])
                    .ExecuteUpdateAsync(update=>update.SetProperty(s=>s.CoordinatorId,ids["officer2"]));
            }
            Assert.Equal(HttpStatusCode.NoContent, (await Send(admin, HttpMethod.Put, $"/api/admin/users/{ids["officer"]}/role", new {role="Student"})).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await officer.GetAsync("/api/osas/scholarships")).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await Send(admin, HttpMethod.Put, $"/api/admin/users/{ids["officer"]}/role", new {role="Osas"})).StatusCode);
            using var officerFresh = await Login("officer");
            var draftInput = new { name="Integration scholarship", provider="Test office", providerKey="ched", type="Financial aid", audience="general", description="Integration test of the full publishing workflow.", officialUrl="https://example.invalid/scholarship", deadlineAt=(string?)null, eligibilityToConfirm=new[]{"Enrollment confirmed"}, requirements=new[]{"Enrollment certificate"} };
            Assert.Equal(HttpStatusCode.Forbidden, (await Send(student2, HttpMethod.Post, "/api/osas/scholarships", draftInput)).StatusCode);
            var createdDraft = await Send(officerFresh, HttpMethod.Post, "/api/osas/scholarships", draftInput);
            Assert.Equal(HttpStatusCode.Created, createdDraft.StatusCode);
            var draft = await createdDraft.Content.ReadFromJsonAsync<JsonElement>(); var draftId=draft.GetProperty("id").GetString();
            Assert.Equal(HttpStatusCode.Conflict, (await Send(officerFresh, HttpMethod.Post, $"/api/osas/scholarships/{draftId}/publish")).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await Send(officerFresh, HttpMethod.Post, $"/api/osas/scholarships/{draftId}/review")).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await Send(officerFresh, HttpMethod.Post, $"/api/osas/scholarships/{draftId}/publish")).StatusCode);
            var edited = await Send(officerFresh, HttpMethod.Put, $"/api/osas/scholarships/{draftId}", draftInput);
            Assert.Equal(HttpStatusCode.OK, edited.StatusCode); var editedData=await edited.Content.ReadFromJsonAsync<JsonElement>();
            Assert.Equal("Draft",editedData.GetProperty("status").GetString()); Assert.Equal(JsonValueKind.Null,editedData.GetProperty("verifiedAt").ValueKind);
            Assert.Equal(HttpStatusCode.NoContent,(await Send(officerFresh,HttpMethod.Delete,$"/api/osas/scholarships/{draftId}")).StatusCode);
            var noticeInput=new {title="Test linked announcement",provider="Test office",category="advisory",summary="Current document guidance",context="Review the current official requirements.",toConfirm=new[]{"Current cycle"},suggestedActions=new[]{"Check provider"},officialUrl="https://example.invalid/notice",scholarshipId=(string?)null};
            var createdNotice=await Send(officerFresh,HttpMethod.Post,"/api/osas/announcements",noticeInput); Assert.Equal(HttpStatusCode.Created,createdNotice.StatusCode);
            var notice=await createdNotice.Content.ReadFromJsonAsync<JsonElement>();var noticeId=notice.GetProperty("id").GetString();
            var general=await anonymous.GetFromJsonAsync<JsonElement>("/api/announcement-threads/general");Assert.Equal(1,general.GetProperty("announcementCount").GetInt32());
            var generalFeed=await anonymous.GetFromJsonAsync<JsonElement>("/api/announcement-threads/general/messages");Assert.Equal(1,generalFeed.GetProperty("total").GetInt32());
            var channelIds=new List<string>();
            for(var number=1;number<=2;number++) {
                var channelPage=await anonymous.GetFromJsonAsync<JsonElement>($"/api/announcement-threads?page={number}&pageSize=20");Assert.Equal(35,channelPage.GetProperty("total").GetInt32());
                channelIds.AddRange(channelPage.GetProperty("items").EnumerateArray().Select(item=>item.GetProperty("id").GetString()!));
            }
            Assert.Equal(35,channelIds.Distinct().Count());

            Assert.Equal(HttpStatusCode.Forbidden,(await Send(officerFresh,HttpMethod.Put,$"/api/osas/announcements/{noticeId}",noticeInput)).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden,(await Send(officerFresh,HttpMethod.Delete,$"/api/osas/announcements/{noticeId}")).StatusCode);
            using (var scope=factory.Services.CreateScope()) {
                var db=scope.ServiceProvider.GetRequiredService<ScholarHubDbContext>();
                var legacy=await db.Announcements.FindAsync(Guid.Parse(noticeId!));
                db.Announcements.Remove(legacy!); await db.SaveChangesAsync();
            }
            var scholarships = await student2.GetFromJsonAsync<JsonElement>("/api/scholarships");
            var scholarshipId = scholarships.GetProperty("items")[0].GetProperty("id").GetString();
            Assert.Equal(HttpStatusCode.NoContent,(await Send(admin,HttpMethod.Put,$"/api/admin/scholarships/{scholarshipId}/coordinator",new {coordinatorId=ids["officer2"]})).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound,(await officerFresh.GetAsync($"/api/osas/scholarships/{scholarshipId}")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden,(await Send(officerFresh,HttpMethod.Put,$"/api/osas/scholarships/{scholarshipId}",draftInput)).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent,(await Send(admin,HttpMethod.Put,$"/api/admin/scholarships/{scholarshipId}/coordinator",new {coordinatorId=ids["officer"]})).StatusCode);
            var linkedInput=new {title="Registrar instructions",provider="OSAS office",category="requirements",summary="Enrollment documents",context="Request the current certificate from the registrar.",toConfirm=Array.Empty<string>(),suggestedActions=Array.Empty<string>(),officialUrl="https://example.invalid/registrar",scholarshipId};
            var linkedResponse=await Send(officerFresh,HttpMethod.Post,"/api/osas/announcements",linkedInput);Assert.Equal(HttpStatusCode.Created,linkedResponse.StatusCode);
            var linkedNotice=await linkedResponse.Content.ReadFromJsonAsync<JsonElement>();var linkedNoticeId=linkedNotice.GetProperty("id").GetString();
            var secondInput=new {title="Office schedule",provider="OSAS office",category="advisory",summary="Office hours",context="Contact the scholarship office during its posted hours.",toConfirm=Array.Empty<string>(),suggestedActions=Array.Empty<string>(),officialUrl="https://example.invalid/hours",scholarshipId};
            Assert.Equal(HttpStatusCode.Created,(await Send(officerFresh,HttpMethod.Post,"/api/osas/announcements",secondInput)).StatusCode);
            var channel=await anonymous.GetFromJsonAsync<JsonElement>($"/api/announcement-threads/{scholarshipId}");Assert.Equal(2,channel.GetProperty("announcementCount").GetInt32());
            Assert.Equal(scholarships.GetProperty("items")[0].GetProperty("name").GetString(),channel.GetProperty("name").GetString());
            var history=await student.GetFromJsonAsync<JsonElement>($"/api/announcement-threads/{scholarshipId}/messages?pageSize=1&page=1");
            var older=await student2.GetFromJsonAsync<JsonElement>($"/api/announcement-threads/{scholarshipId}/messages?pageSize=1&page=2");
            Assert.Equal(2,history.GetProperty("total").GetInt32());Assert.NotEqual(history.GetProperty("items")[0].GetProperty("id").GetString(),older.GetProperty("items")[0].GetProperty("id").GetString());
            var searched=await anonymous.GetFromJsonAsync<JsonElement>($"/api/announcement-threads/{scholarshipId}/messages?search=REGISTRAR");Assert.Equal(1,searched.GetProperty("total").GetInt32());
            var foundChannels=await anonymous.GetFromJsonAsync<JsonElement>("/api/announcement-threads?search=REGISTRAR");Assert.Equal(1,foundChannels.GetProperty("total").GetInt32());
            Assert.Equal(HttpStatusCode.Unauthorized,(await Send(anonymous,HttpMethod.Put,$"/api/announcements/{linkedNoticeId}/like",new {liked=true})).StatusCode);
            foreach(var _ in Enumerable.Range(0,2))Assert.Equal(HttpStatusCode.OK,(await Send(student,HttpMethod.Put,$"/api/announcements/{linkedNoticeId}/like",new {liked=true})).StatusCode);
            var secondLike=await Send(student2,HttpMethod.Put,$"/api/announcements/{linkedNoticeId}/like",new {liked=true});var reaction=await secondLike.Content.ReadFromJsonAsync<JsonElement>();Assert.Equal(2,reaction.GetProperty("likeCount").GetInt32());
            var likedFeed=await student.GetFromJsonAsync<JsonElement>($"/api/announcement-threads/{scholarshipId}/messages?search=registrar");Assert.True(likedFeed.GetProperty("items")[0].GetProperty("likedByMe").GetBoolean());Assert.Equal(2,likedFeed.GetProperty("items")[0].GetProperty("likeCount").GetInt32());
            var unliked=await Send(student2,HttpMethod.Put,$"/api/announcements/{linkedNoticeId}/like",new {liked=false});var unlikedState=await unliked.Content.ReadFromJsonAsync<JsonElement>();Assert.Equal(1,unlikedState.GetProperty("likeCount").GetInt32());Assert.False(unlikedState.GetProperty("likedByMe").GetBoolean());
            var anonymousFeed=await anonymous.GetFromJsonAsync<JsonElement>($"/api/announcement-threads/{scholarshipId}/messages?search=registrar");Assert.False(anonymousFeed.GetProperty("items")[0].GetProperty("likedByMe").GetBoolean());
            using(var scope=factory.Services.CreateScope()) {
                var db=scope.ServiceProvider.GetRequiredService<ScholarHubDbContext>();
                db.Announcements.Add(new Announcement {ScholarshipId=Guid.Parse(scholarshipId!),Title="Simulated hidden notice",Provider="Test",Context="not real",Summary="not real",OfficialUrl="https://example.invalid/sample",IsSample=true,PublishedAtUtc=DateTimeOffset.UtcNow});
                db.Announcements.Add(new Announcement {ScholarshipId=Guid.Parse(scholarshipId!),Title="Unpublished hidden notice",Provider="Test",Context="not published",Summary="not published",OfficialUrl="https://example.invalid/draft"});
                await db.SaveChangesAsync();
                Assert.Equal(1,await db.AnnouncementLikes.CountAsync(l=>l.AnnouncementId==Guid.Parse(linkedNoticeId!)));
            }
            var actualFeed=await anonymous.GetFromJsonAsync<JsonElement>($"/api/announcement-threads/{scholarshipId}/messages");Assert.Equal(2,actualFeed.GetProperty("total").GetInt32());
            var document=scholarships.GetProperty("items")[0].GetProperty("sampleDocuments")[0].GetString()!;
            var criterion="eligibility:"+scholarships.GetProperty("items")[0].GetProperty("eligibilityToConfirm")[0].GetString();
            Assert.Equal(HttpStatusCode.NotFound,(await Send(student2,HttpMethod.Patch,$"/api/requirements/{scholarshipId}",new {items=new Dictionary<string,bool>{{criterion,true}}})).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent,(await Send(student2,HttpMethod.Patch,$"/api/requirements/{scholarshipId}",new {items=new Dictionary<string,bool>{{document,true}}})).StatusCode);
            var progress=await student2.GetFromJsonAsync<Dictionary<string,bool>>($"/api/requirements/{scholarshipId}");
            Assert.True(progress![document]);Assert.False(progress.ContainsKey(criterion));
            Assert.Contains(scholarshipId!,await student2.GetStringAsync("/api/tracked"));
            Assert.Equal(HttpStatusCode.NotFound,(await Send(student2,HttpMethod.Patch,$"/api/requirements/{scholarshipId}",new {items=new Dictionary<string,bool>{{"Invented criterion",true}}})).StatusCode);
            foreach(var stage in new[]{"preparing","submitted","waiting","approved"}) {
                Assert.Equal(HttpStatusCode.NoContent,(await Send(student2,HttpMethod.Put,$"/api/tracked/{scholarshipId}",new{stage})).StatusCode);
                var filtered=await student2.GetFromJsonAsync<JsonElement>($"/api/tracked/scholarships?stage={stage}");
                Assert.Equal(1,filtered.GetProperty("total").GetInt32());
                var other=await student.GetFromJsonAsync<JsonElement>($"/api/tracked/scholarships?stage={stage}");Assert.Equal(0,other.GetProperty("total").GetInt32());
            }
            var trackedChannels=await student2.GetFromJsonAsync<JsonElement>("/api/announcement-threads?pageSize=20");
            Assert.Equal(scholarshipId,trackedChannels.GetProperty("items")[0].GetProperty("id").GetString());
            Assert.True(trackedChannels.GetProperty("items")[0].GetProperty("isTracked").GetBoolean());
            var otherChannels=await student.GetFromJsonAsync<JsonElement>("/api/announcement-threads?pageSize=20");
            Assert.DoesNotContain(otherChannels.GetProperty("items").EnumerateArray(),item=>item.GetProperty("isTracked").GetBoolean());
            Assert.Equal(HttpStatusCode.BadRequest,(await student2.GetAsync("/api/tracked/scholarships?stage=invalid")).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized,(await anonymous.GetAsync("/api/tracked/scholarships")).StatusCode);
            var questionResponse = await Send(student2, HttpMethod.Post, "/api/questions", new { scholarshipId, subject="Documents to prepare", message="Which income document should I request from the issuing office?" });
            Assert.Equal(HttpStatusCode.Created, questionResponse.StatusCode);
            var question = await questionResponse.Content.ReadFromJsonAsync<JsonElement>(); var questionId = question.GetProperty("id").GetString();
            Assert.Equal(HttpStatusCode.NoContent,(await Send(admin,HttpMethod.Put,$"/api/admin/scholarships/{scholarshipId}/coordinator",new {coordinatorId=ids["officer2"]})).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound,(await officerFresh.GetAsync($"/api/osas/questions/{questionId}")).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound,(await Send(officerFresh,HttpMethod.Post,$"/api/osas/questions/{questionId}/messages",new {reply="Unauthorized"})).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent,(await Send(admin,HttpMethod.Put,$"/api/admin/scholarships/{scholarshipId}/coordinator",new {coordinatorId=ids["officer"]})).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await Send(student2, HttpMethod.Post, $"/api/osas/questions/{questionId}/reply", new {reply="Self reply"})).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await Send(officerFresh, HttpMethod.Post, $"/api/osas/questions/{questionId}/reply", new {reply="Please review the current provider checklist and request the listed income evidence."})).StatusCode);
            Assert.Equal(HttpStatusCode.Conflict, (await Send(officerFresh, HttpMethod.Post, $"/api/osas/questions/{questionId}/reply", new {reply="A duplicate answer should fail."})).StatusCode);
            Assert.Contains("Please review", await student2.GetStringAsync("/api/questions"));
            Assert.Equal(HttpStatusCode.OK,(await student2.GetAsync($"/api/questions/{questionId}")).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound,(await student.GetAsync($"/api/questions/{questionId}")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden,(await student.GetAsync($"/api/osas/questions/{questionId}")).StatusCode);
            var thread=await officerFresh.GetFromJsonAsync<JsonElement>($"/api/osas/questions/{questionId}");
            Assert.False(string.IsNullOrWhiteSpace(thread.GetProperty("scholarshipName").GetString()));
            Assert.Equal(HttpStatusCode.NotFound,(await Send(student,HttpMethod.Post,$"/api/questions/{questionId}/messages",new {reply="Unauthorized follow-up"})).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound,(await student.GetAsync($"/api/questions/{questionId}/messages")).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden,(await Send(student2,HttpMethod.Post,$"/api/osas/questions/{questionId}/messages",new {reply="Impersonating office"})).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest,(await Send(student2,HttpMethod.Post,$"/api/questions/{questionId}/messages",new {reply=" "})).StatusCode);
            Assert.Equal(HttpStatusCode.Created,(await Send(student2,HttpMethod.Post,$"/api/questions/{questionId}/messages",new {reply="Can I submit the certificate tomorrow?"})).StatusCode);
            var reopened=await student2.GetFromJsonAsync<JsonElement>($"/api/questions/{questionId}");Assert.Equal("Open",reopened.GetProperty("status").GetString());
            Assert.Equal(HttpStatusCode.Created,(await Send(officerFresh,HttpMethod.Post,$"/api/osas/questions/{questionId}/messages",new {reply="Please submit before the confirmed deadline."})).StatusCode);
            var replied=await student2.GetFromJsonAsync<JsonElement>($"/api/questions/{questionId}");Assert.Equal("Answered",replied.GetProperty("status").GetString());
            var questionCounts=await student2.GetFromJsonAsync<JsonElement>("/api/questions/counts");
            Assert.Equal(1,questionCounts.GetProperty("all").GetInt32());Assert.Equal(0,questionCounts.GetProperty("pending").GetInt32());Assert.Equal(1,questionCounts.GetProperty("answered").GetInt32());
            Assert.Equal(1,(await student2.GetFromJsonAsync<JsonElement>("/api/questions?status=answered")).GetProperty("total").GetInt32());
            Assert.Equal(0,(await student2.GetFromJsonAsync<JsonElement>("/api/questions?status=pending")).GetProperty("total").GetInt32());
            Assert.Equal(0,(await student.GetFromJsonAsync<JsonElement>("/api/questions/counts")).GetProperty("all").GetInt32());
            Assert.Equal(HttpStatusCode.BadRequest,(await student2.GetAsync("/api/questions?status=invalid")).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized,(await anonymous.GetAsync("/api/questions/counts")).StatusCode);
            var conversation=await student2.GetFromJsonAsync<JsonElement>($"/api/questions/{questionId}/messages?pageSize=1");
            Assert.Equal(2,conversation.GetProperty("total").GetInt32());Assert.True(conversation.GetProperty("items")[0].GetProperty("isOfficer").GetBoolean());
            var inquiryHistory=await student2.GetFromJsonAsync<JsonElement>($"/api/questions/{questionId}/messages?pageSize=1&page=2");
            Assert.Contains("certificate tomorrow",inquiryHistory.GetProperty("items")[0].GetProperty("body").GetString());
            // Opted-out recipients remain queued and no SMTP is invoked. Delivery below uses a test-only sender.
            var dispatcher = new ReminderService(factory.Services.GetRequiredService<IServiceScopeFactory>(),factory.Services.GetRequiredService<IConfiguration>(),Microsoft.Extensions.Logging.Abstractions.NullLogger<ReminderService>.Instance);
            await dispatcher.Dispatch(CancellationToken.None);
            using(var emailScope=factory.Services.CreateScope()) {
                var emailDb=emailScope.ServiceProvider.GetRequiredService<ScholarHubDbContext>();
                var profile=await emailDb.Profiles.FindAsync(ids["student2"]);
                if(profile is null) { profile=new StudentProfile{UserId=ids["student2"]};emailDb.Profiles.Add(profile); }
                profile.EmailForReminders="student2@example.invalid";profile.ReminderConsent=true;await emailDb.SaveChangesAsync();
            }
            await dispatcher.Dispatch(CancellationToken.None);
            var deliveredAfterOptIn=FakeEmail.Deliveries;
            using(var emailScope=factory.Services.CreateScope()) {
                var emailDb=emailScope.ServiceProvider.GetRequiredService<ScholarHubDbContext>();
                Assert.Equal(2,await emailDb.Notifications.CountAsync(n=>n.UserId==ids["student2"]&&n.EmailSentAtUtc!=null));
                Assert.False(await emailDb.Notifications.AnyAsync(n=>n.UserId==ids["student2"]&&n.EmailPending));
            }
            await dispatcher.Dispatch(CancellationToken.None);
            Assert.Equal(deliveredAfterOptIn,FakeEmail.Deliveries);
            using(var emailScope=factory.Services.CreateScope()) {
                var emailDb=emailScope.ServiceProvider.GetRequiredService<ScholarHubDbContext>();
                var due=Scholarship.Create("Email deadline test","Test office","ched","Government","general","Test only","https://example.invalid",DateTimeOffset.UtcNow.AddDays(3),["Test eligibility"],["Test document"]);
                due.PublishCatalog("test-email",null,"Confirm the official provider deadline",DateTimeOffset.UtcNow);
                emailDb.Scholarships.Add(due);emailDb.Tracking.Add(new TrackedScholarship{UserId=ids["student2"],ScholarshipId=due.Id,Stage=TrackingStage.Preparing});await emailDb.SaveChangesAsync();
            }
            await dispatcher.Dispatch(CancellationToken.None);
            Assert.Equal(deliveredAfterOptIn+1,FakeEmail.Deliveries);
            await dispatcher.Dispatch(CancellationToken.None);
            Assert.Equal(deliveredAfterOptIn+1,FakeEmail.Deliveries);
            string otherQuestionId;
            using (var questionScope = factory.Services.CreateScope()) {
                var questionDb = questionScope.ServiceProvider.GetRequiredService<ScholarHubDbContext>();
                var otherQuestion = StudentQuestion.Ask(ids["student"], Guid.Parse(scholarshipId!), "Enrollment", "Which enrollment certificate is required?");
                questionDb.StudentQuestions.Add(otherQuestion); await questionDb.SaveChangesAsync(); otherQuestionId = otherQuestion.Id.ToString();
            }
            Assert.Equal(HttpStatusCode.Unauthorized, (await Send(anonymous,HttpMethod.Post,"/api/questions/batch-delete",new {ids=new[]{questionId}})).StatusCode);
            Assert.Equal(HttpStatusCode.Forbidden, (await Send(student2,HttpMethod.Post,"/api/osas/questions/batch-delete",new {ids=new[]{questionId}})).StatusCode);
            Assert.Equal(HttpStatusCode.BadRequest, (await Send(student2,HttpMethod.Post,"/api/questions/batch-delete",new {ids=Array.Empty<string>()})).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await Send(student2,HttpMethod.Post,"/api/questions/batch-delete",new {ids=new[]{questionId,otherQuestionId}})).StatusCode);
            Assert.Equal(HttpStatusCode.OK, (await student2.GetAsync($"/api/questions/{questionId}")).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await Send(student2,HttpMethod.Post,"/api/questions/batch-delete",new {ids=new[]{questionId}})).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await student2.GetAsync($"/api/questions/{questionId}")).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await Send(officerFresh,HttpMethod.Post,"/api/osas/questions/batch-delete",new {ids=new[]{otherQuestionId}})).StatusCode);
            using (var auditScope = factory.Services.CreateScope()) {
                var auditDb = auditScope.ServiceProvider.GetRequiredService<ScholarHubDbContext>();
                Assert.Equal(2, await auditDb.AuditLogs.CountAsync(log=>log.Action=="question.deleted"));
                Assert.Equal(2, await auditDb.AuditLogs.CountAsync(log=>log.Action=="question.message"));
                Assert.False(await auditDb.InquiryMessages.AnyAsync());
            }
            Assert.Equal(HttpStatusCode.NoContent, (await Send(admin, HttpMethod.Post, $"/api/admin/users/{ids["student"]}/status", new {action="deactivate"})).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await student.GetAsync("/api/dashboard")).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await Send(admin, HttpMethod.Post, $"/api/admin/users/{ids["student"]}/status", new {action="reactivate"})).StatusCode);

            Assert.Equal(HttpStatusCode.NoContent, (await Send(admin, HttpMethod.Post, $"/api/admin/users/{ids["student2"]}/lock")).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await student2.GetAsync("/api/questions")).StatusCode);
            Assert.Equal(HttpStatusCode.NoContent, (await Send(admin, HttpMethod.Delete, $"/api/admin/users/{ids["student2"]}/lock")).StatusCode);
            // Demoting the other administrator revokes their cookie, leaving exactly one active administrator.
            Assert.Equal(HttpStatusCode.NoContent, (await Send(admin, HttpMethod.Put, $"/api/admin/users/{ids["admin2"]}/role", new {role="Student"})).StatusCode);
            Assert.Equal(HttpStatusCode.Unauthorized, (await admin2.GetAsync("/api/admin/users")).StatusCode);
            Assert.Equal(HttpStatusCode.Conflict, (await Send(admin, HttpMethod.Post, "/api/auth/delete-account", new {password=Password})).StatusCode);
            var invited = await Send(admin, HttpMethod.Post, "/api/admin/officers", new {firstName="New", lastName="Officer", email="invited@example.invalid", role="Admin"});
            Assert.Equal(HttpStatusCode.Created, invited.StatusCode);
            var invitedStudent=await Send(admin,HttpMethod.Post,"/api/admin/students",new {firstName="New",lastName="Student",email="invited-student@example.invalid"});
            Assert.Equal(HttpStatusCode.Created,invitedStudent.StatusCode);
            using (var scope = factory.Services.CreateScope())
            {
                var users = scope.ServiceProvider.GetRequiredService<UserManager<AppUser>>(); var account = await users.FindByEmailAsync("invited@example.invalid");
                Assert.NotNull(account); Assert.Equal(new[] {"Osas"}, await users.GetRolesAsync(account));
                var studentAccount=await users.FindByEmailAsync("invited-student@example.invalid");
                Assert.NotNull(studentAccount);Assert.Equal(new[] {"Student"},await users.GetRolesAsync(studentAccount));
            }
            Assert.Equal(HttpStatusCode.NoContent, (await Send(admin, HttpMethod.Delete, $"/api/admin/users/{ids["student"]}")).StatusCode);
            var audit = await admin.GetStringAsync("/api/admin/audit/paged?pageSize=50");
            Assert.Contains("account.delete", audit); Assert.Contains("question.replied", audit); Assert.Contains("account.role", audit);
            // Two administrators racing to demote one another must not remove both administrators.
            Assert.Equal(HttpStatusCode.NoContent,(await Send(admin,HttpMethod.Put,$"/api/admin/users/{ids["admin2"]}/role",new {role="Admin"})).StatusCode);
            async Task<bool> Demote(string actor,string target) {
                using var scope=factory.Services.CreateScope();
                return await scope.ServiceProvider.GetRequiredService<AccountAdministration>().Change(ids[actor],ids[target],"role","Student",CancellationToken.None) is null;
            }
            var races=await Task.WhenAll(Demote("admin","admin2"),Demote("admin2","admin"));
            Assert.Single(races, success=>success);
            using (var scope=factory.Services.CreateScope()) {
                var db=scope.ServiceProvider.GetRequiredService<ScholarHubDbContext>();
                Assert.Equal(1,await (from membership in db.UserRoles join r in db.Roles on membership.RoleId equals r.Id where r.Name=="Admin" select membership).CountAsync());
            }

        }
        finally
        {
            Environment.SetEnvironmentVariable("ConnectionStrings__Postgres", previousConnection); Environment.SetEnvironmentVariable("Development__CreateAndSeed", previousSeed);
            NpgsqlConnection.ClearAllPools();
            await using var drop = new NpgsqlCommand($"DROP DATABASE \"{database}\" WITH (FORCE)", control); await drop.ExecuteNonQueryAsync();
        }
    }
    private static async Task<HttpResponseMessage> Send(HttpClient client, HttpMethod method, string url, object? body = null)
    {
        var token = await client.GetFromJsonAsync<JsonElement>("/api/security/csrf");
        using var request = new HttpRequestMessage(method, url); request.Headers.Add("X-CSRF-TOKEN", token.GetProperty("token").GetString());
        if (body is not null) request.Content = JsonContent.Create(body);
        return await client.SendAsync(request);
    }
    private sealed class FakeEmail : IEmailDelivery {
        public static int Deliveries;
        public Task Send(string recipient,string subject,string body,CancellationToken ct,string? htmlBody=null) { Interlocked.Increment(ref Deliveries);return Task.CompletedTask; }
    }
}
