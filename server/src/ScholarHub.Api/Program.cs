using System.Security.Claims;
using System.Text;
using Microsoft.AspNetCore.WebUtilities;
using System.Threading.RateLimiting;
using FluentValidation;
using Microsoft.AspNetCore.Antiforgery;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using ScholarHub.Application;
using ScholarHub.Application.Eligibility;
using ScholarHub.Domain;
using ScholarHub.Infrastructure;

var builder = WebApplication.CreateBuilder(args);
LocalDevelopmentSettings.Load(builder);
if (string.IsNullOrWhiteSpace(builder.Configuration["Site:PublicUrl"]) &&
    !string.IsNullOrWhiteSpace(builder.Configuration["RENDER_EXTERNAL_URL"]))
    builder.Configuration["Site:PublicUrl"] = builder.Configuration["RENDER_EXTERNAL_URL"];
if (string.IsNullOrWhiteSpace(builder.Configuration.GetConnectionString("Postgres")))
    builder.Configuration["ConnectionStrings:Postgres"] = DatabaseConnection.Resolve(builder.Configuration);
if (builder.Configuration.GetValue<bool>("check-database-schema"))
{
    Console.WriteLine("SCHEMA_STATE=" + await DatabaseConnection.InspectSchema(DatabaseConnection.Resolve(builder.Configuration)));
    return;
}
builder.Services.AddOpenApi();
builder.Services.AddProblemDetails();
builder.Services.AddHealthChecks();
if (!builder.Environment.IsDevelopment() && !string.IsNullOrWhiteSpace(builder.Configuration["RENDER_EXTERNAL_URL"]))
    builder.Services.Configure<ForwardedHeadersOptions>(options => {
        // Render terminates TLS at its proxy. Trust only the forwarded scheme, not client IP or host.
        options.ForwardedHeaders = ForwardedHeaders.XForwardedProto;
        options.ForwardLimit = 1;
        options.KnownIPNetworks.Clear();
        options.KnownProxies.Clear();
    });
builder.Services.AddSignalR();
builder.Services.AddSingleton<RealtimePublisher>();
builder.Services.AddAntiforgery(o => { o.HeaderName = "X-CSRF-TOKEN"; o.Cookie.Name = builder.Environment.IsDevelopment() ? "ScholarHub.Csrf.Dev" : "__Host-ScholarHub.Csrf"; o.Cookie.HttpOnly = true; o.Cookie.Path="/"; o.Cookie.SecurePolicy = builder.Environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always; o.Cookie.SameSite = SameSiteMode.Strict; });
var connection = builder.Configuration.GetConnectionString("Postgres") ?? throw new InvalidOperationException("Postgres connection string is missing.");
builder.Services.AddDbContext<ScholarHubDbContext>(o => o.UseNpgsql(connection));
builder.Services.AddDataProtection().SetApplicationName("ScholarHub").PersistKeysToDbContext<ScholarHubDbContext>();
builder.Services.AddScoped<IEmailDelivery,SmtpEmailDelivery>();
builder.Services.AddHostedService<ReminderService>();
builder.Services.AddScoped<EmailPinSender>();
if (!builder.Environment.IsDevelopment() &&
    (!builder.Configuration.GetValue<bool>("Email:Enabled") || string.IsNullOrWhiteSpace(builder.Configuration["Site:PublicUrl"])))
    throw new InvalidOperationException("Production requires SMTP email delivery and Site:PublicUrl for account verification.");
builder.Services.AddIdentityCore<AppUser>(o => {
    o.User.RequireUniqueEmail = true;
    o.Password.RequiredLength = 12;
    o.Password.RequireDigit = true;
    o.Password.RequireUppercase = true;
    o.Password.RequireLowercase = true;
    o.Password.RequireNonAlphanumeric = true;
    o.Lockout.MaxFailedAccessAttempts = 5;
    o.Lockout.DefaultLockoutTimeSpan = TimeSpan.FromMinutes(15);
    o.SignIn.RequireConfirmedEmail = true;
}).AddRoles<IdentityRole>().AddSignInManager().AddEntityFrameworkStores<ScholarHubDbContext>().AddDefaultTokenProviders();
builder.Services.AddAuthentication(IdentityConstants.ApplicationScheme).AddIdentityCookies();
builder.Services.ConfigureApplicationCookie(options => {
        options.Cookie.Name = builder.Environment.IsDevelopment() ? "ScholarHub.Session.Dev" : "__Host-ScholarHub.Session";
        options.Cookie.HttpOnly = true; options.Cookie.SecurePolicy = builder.Environment.IsDevelopment() ? CookieSecurePolicy.SameAsRequest : CookieSecurePolicy.Always;
        options.Cookie.SameSite = SameSiteMode.Strict; options.Cookie.Path = "/";
        options.SlidingExpiration = true; options.ExpireTimeSpan = TimeSpan.FromHours(8);
        options.Events.OnValidatePrincipal = async context => {
            await SecurityStampValidator.ValidatePrincipalAsync(context);
            if (context.Principal?.Identity?.IsAuthenticated != true) return;
            var users = context.HttpContext.RequestServices.GetRequiredService<UserManager<AppUser>>();
            var account = await users.GetUserAsync(context.Principal);
            if (account is null || !account.IsActive || await users.IsLockedOutAsync(account)) {
                context.RejectPrincipal();
                await context.HttpContext.RequestServices.GetRequiredService<SignInManager<AppUser>>().SignOutAsync();
            }
        };
        options.Events.OnRedirectToLogin = ctx => { ctx.Response.StatusCode = 401; return Task.CompletedTask; };
        options.Events.OnRedirectToAccessDenied = ctx => { ctx.Response.StatusCode = 403; return Task.CompletedTask; };
});
builder.Services.Configure<SecurityStampValidatorOptions>(o => o.ValidationInterval = TimeSpan.Zero);
builder.Services.AddScoped<AccountAdministration>();
builder.Services.AddAuthorization(options => {
    options.AddPolicy("StudentOnly", p => p.RequireAuthenticatedUser().RequireRole("Student").RequireAssertion(c => !c.User.IsInRole("Osas") && !c.User.IsInRole("Admin")));
    options.AddPolicy("OsasOnly", p => p.RequireAuthenticatedUser().RequireRole("Osas").RequireAssertion(c => !c.User.IsInRole("Admin")));
    options.AddPolicy("AdminOnly", p => p.RequireAuthenticatedUser().RequireRole("Admin"));
});
builder.Services.AddScoped<IPortalRepository, PortalRepository>();
builder.Services.AddScoped<IOperationsRepository, OperationsRepository>();
builder.Services.AddScoped<SearchScholarshipsHandler>();
builder.Services.AddScoped<EligibilityHandler>();
builder.Services.AddScoped<EligibilityWizardHandler>();
builder.Services.AddScoped<IValidator<ScholarshipInput>, ScholarshipInputValidator>();
builder.Services.AddScoped<IValidator<AnnouncementInput>, AnnouncementInputValidator>();
builder.Services.AddScoped<IValidator<QuestionInput>, QuestionInputValidator>();
builder.Services.AddScoped<IValidator<QuestionReplyInput>, QuestionReplyInputValidator>();
builder.Services.AddScoped<IValidator<RegisterInput>, RegisterInputValidator>();
builder.Services.AddScoped<IValidator<ConfirmEmailPinInput>, ConfirmEmailPinInputValidator>();
builder.Services.AddRateLimiter(o => {
    o.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    o.AddPolicy("auth", http => RateLimitPartition.GetFixedWindowLimiter(
        http.Connection.RemoteIpAddress?.ToString() ?? "unknown", _ => new FixedWindowRateLimiterOptions {
            PermitLimit = 8, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    o.AddPolicy("reactions", http => RateLimitPartition.GetFixedWindowLimiter(
        http.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? http.Connection.RemoteIpAddress?.ToString() ?? "anon",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 120, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
    o.AddPolicy("eligibility", http => RateLimitPartition.GetFixedWindowLimiter(
        http.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? http.Connection.RemoteIpAddress?.ToString() ?? "anon",
        _ => new FixedWindowRateLimiterOptions { PermitLimit = 15, Window = TimeSpan.FromMinutes(1), QueueLimit = 0 }));
});

var app = builder.Build();
app.UseExceptionHandler();
if (!app.Environment.IsDevelopment() && !string.IsNullOrWhiteSpace(app.Configuration["RENDER_EXTERNAL_URL"]))
    app.UseForwardedHeaders();
if (!app.Environment.IsDevelopment()) { app.UseHsts(); app.UseHttpsRedirection(); }
app.Use(async (ctx,next) => {
    ctx.Response.Headers["X-Content-Type-Options"] = "nosniff";
    ctx.Response.Headers["X-Frame-Options"] = "DENY";
    ctx.Response.Headers["Referrer-Policy"] = "no-referrer";
    ctx.Response.Headers["Content-Security-Policy"] = ctx.Request.Path.StartsWithSegments("/api") || ctx.Request.Path.StartsWithSegments("/health")
        ? "default-src 'none'; frame-ancestors 'none'"
        : "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' wss:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'";
    await next();
});
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseAuthentication(); app.UseAuthorization(); app.UseRateLimiter(); app.UseAntiforgery();
if (app.Environment.IsDevelopment()) app.MapOpenApi();
app.MapHealthChecks("/health");
app.MapHub<ScholarHubHub>("/api/realtime").RequireAuthorization();

// Schema changes are applied by EF migrations before API startup (Windows launcher or deployment pipeline).
if (app.Environment.IsDevelopment() && app.Configuration.GetValue<bool>("Development:CreateAndSeed"))
{
    await SeedData.Initialize(app.Services);
}
else if (!app.Environment.IsDevelopment())
{
    // Apply reviewed EF migrations before app startup; role initialization never creates accounts.
    await SeedData.EnsureRoles(app.Services);
}

await SeedData.EnsureCatalog(app.Services);

static string? UserId(ClaimsPrincipal user) => user.FindFirstValue(ClaimTypes.NameIdentifier);
static IResult Invalid(string field,string error) => Results.ValidationProblem(new Dictionary<string,string[]> { [field]=[error] });
static async Task<IResult?> Validate<T>(T input,IValidator<T> validator,CancellationToken ct)
{
    var result = await validator.ValidateAsync(input,ct);
    return result.IsValid ? null : Results.ValidationProblem(result.Errors.GroupBy(e=>e.PropertyName)
        .ToDictionary(g=>char.ToLowerInvariant(g.Key[0])+g.Key[1..],g=>g.Select(e=>e.ErrorMessage).ToArray()));
}

var api = app.MapGroup("/api");
// All mutations require a same-origin antiforgery header, including anonymous registration/login.
api.AddEndpointFilter(async (context,next) => {
    if (HttpMethods.IsGet(context.HttpContext.Request.Method) || HttpMethods.IsHead(context.HttpContext.Request.Method)) return await next(context);
    try {
        await context.HttpContext.RequestServices.GetRequiredService<IAntiforgery>().ValidateRequestAsync(context.HttpContext);
    } catch (AntiforgeryValidationException) { return Results.Problem(statusCode:400,title:"Invalid or missing CSRF token."); }
    return await next(context);
});
api.MapGet("/security/csrf",(HttpContext ctx,IAntiforgery anti) => {
    ctx.Response.Headers["Cache-Control"] = "no-store";
    return Results.Ok(new { token = anti.GetAndStoreTokens(ctx).RequestToken });
}).AllowAnonymous();

api.MapStudentEligibility();
var auth=api.MapGroup("/auth");
auth.MapPost("/register",async (RegisterInput input,UserManager<AppUser> users,ScholarHubDbContext db,
    IPasswordHasher<AppUser> hasher,EmailPinSender sender,IPortalRepository repo,
    IValidator<RegisterInput> validator,CancellationToken ct) => {
    if (await db.SystemSettings.AsNoTracking().AnyAsync(x=>x.Id==1 && !x.StudentRegistrationOpen,ct))
        return Results.Problem(statusCode:403,title:"Student registration is temporarily closed.");
    var invalid=await Validate(input,validator,ct);
    if (invalid is not null) return invalid;
    var email=input.Email.Trim().ToLowerInvariant();
    if (await users.FindByEmailAsync(email) is not null)
        return Results.Problem(statusCode:409,title:"Unable to create this account. Check your details or sign in.");

    var u=new AppUser { UserName=email, Email=email, EmailConfirmed=false,
        FirstName=input.FirstName.Trim(), LastName=input.LastName.Trim() };
    var code=EmailPinPolicy.NewCode();
    u.EmailPinHash=hasher.HashPassword(u,code);
    u.EmailPinExpiresAtUtc=DateTimeOffset.UtcNow.Add(EmailPinPolicy.ValidFor);
    u.EmailPinLastSentAtUtc=DateTimeOffset.UtcNow;
    var result=await users.CreateAsync(u,input.Password);
    if (!result.Succeeded) return Results.ValidationProblem(new Dictionary<string,string[]> {
        ["password"]=result.Errors.Select(e=>e.Description).ToArray() });
    var roleResult=await users.AddToRoleAsync(u,"Student");
    if (!roleResult.Succeeded) throw new InvalidOperationException("Student role assignment failed.");
    await repo.Audit(u.Id,"account.created",u.Id,ct);
    try { await sender.SendConfirmationCode(u.Email!,code,ct); }
    catch (Exception) when (!ct.IsCancellationRequested) { return Results.Problem(statusCode:503,
        title:"Account created but the confirmation email could not be sent. Use resend on the verification screen."); }
    return Results.Accepted(value:new { message="Enter the six-digit code sent to your email. It expires in ten minutes." });
}).AllowAnonymous().RequireRateLimiting("auth");

auth.MapPost("/confirm-email-pin",async (ConfirmEmailPinInput input,UserManager<AppUser> users,
    IPasswordHasher<AppUser> hasher,IPortalRepository repo,
    IValidator<ConfirmEmailPinInput> validator,CancellationToken ct) => {
    var invalid=await Validate(input,validator,ct);
    if (invalid is not null) return invalid;
    var user=await users.FindByEmailAsync(input.Email.Trim().ToLowerInvariant());
    var now=DateTimeOffset.UtcNow;
    if (user is null || user.EmailConfirmed || string.IsNullOrWhiteSpace(user.EmailPinHash) ||
        !EmailPinPolicy.CanAttempt(user.EmailPinExpiresAtUtc,user.EmailPinFailedAttempts,now))
        return Results.Problem(statusCode:400,title:"Invalid or expired code. Request a new code if needed.");
    var match=hasher.VerifyHashedPassword(user,user.EmailPinHash,input.Code);
    if (match == PasswordVerificationResult.Failed) {
        user.EmailPinFailedAttempts++;
        await users.UpdateAsync(user);
        return Results.Problem(statusCode:400,title:"Invalid or expired code. Request a new code if needed.");
    }
    user.EmailConfirmed=true;
    user.EmailPinHash=null;
    user.EmailPinExpiresAtUtc=null;
    user.EmailPinLastSentAtUtc=null;
    user.EmailPinFailedAttempts=0;
    var updated=await users.UpdateAsync(user);
    if (!updated.Succeeded) return Results.Problem(statusCode:409,title:"Unable to confirm email. Retry the request.");
    await repo.Audit(user.Id,"account.email-confirmed",user.Id,ct);
    return Results.Ok(new { message="Email confirmed. You can now sign in." });
}).AllowAnonymous().RequireRateLimiting("auth");

auth.MapPost("/resend-confirmation",async (ForgotPasswordInput input,UserManager<AppUser> users,
    IPasswordHasher<AppUser> hasher,EmailPinSender sender,CancellationToken ct) => {
    const string response="If your account is awaiting confirmation, a new code will be sent when the cooldown permits.";
    if (string.IsNullOrWhiteSpace(input.Email) || input.Email.Length>254)
        return Results.Ok(new { message=response });
    var user=await users.FindByEmailAsync(input.Email.Trim().ToLowerInvariant());
    if (user is null || user.EmailConfirmed) return Results.Ok(new { message=response });
    var now=DateTimeOffset.UtcNow;
    if (!EmailPinPolicy.CanResend(user.EmailPinLastSentAtUtc,now))
        return Results.Ok(new { message=response });
    var code=EmailPinPolicy.NewCode();
    user.EmailPinHash=hasher.HashPassword(user,code);
    user.EmailPinExpiresAtUtc=now.Add(EmailPinPolicy.ValidFor);
    user.EmailPinLastSentAtUtc=now;
    user.EmailPinFailedAttempts=0;
    var updated=await users.UpdateAsync(user);
    if (!updated.Succeeded) return Results.Problem(statusCode:409,title:"Unable to resend confirmation code.");
    await sender.SendConfirmationCode(user.Email!,code,ct);
    return Results.Ok(new { message=response });
}).AllowAnonymous().RequireRateLimiting("auth");

auth.MapPost("/forgot-password",async (ForgotPasswordInput input,UserManager<AppUser> users,IEmailDelivery sender,IConfiguration config,CancellationToken ct) => {
    var user=string.IsNullOrWhiteSpace(input.Email)?null:await users.FindByEmailAsync(input.Email.Trim());
    if(config.GetValue<bool>("Email:Enabled") && user is not null && await users.IsEmailConfirmedAsync(user)) {
        var token=WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(await users.GeneratePasswordResetTokenAsync(user)));
        var site=config["Site:PublicUrl"] ?? throw new InvalidOperationException("Public site URL is missing.");
        await sender.Send(user.Email!,"Reset your ScholarHub password",
            $"To reset your password open: {site.TrimEnd('/')}/reset-password?userId={Uri.EscapeDataString(user.Id)}&token={Uri.EscapeDataString(token)}",ct);
    }
    return Results.Ok(new { message="If the account exists, reset instructions have been sent." });
}).AllowAnonymous().RequireRateLimiting("auth");
auth.MapPost("/reset-password",async (ResetPasswordInput input,UserManager<AppUser> users,IPortalRepository repo,CancellationToken ct) => {
    var user=await users.FindByIdAsync(input.UserId);
    if(user is null)return Results.Problem(statusCode:400,title:"Invalid reset request.");
    try {
        var token=Encoding.UTF8.GetString(WebEncoders.Base64UrlDecode(input.Token));
        var result=await users.ResetPasswordAsync(user,token,input.Password);
        if(result.Succeeded) await repo.Audit(user.Id,"account.password-reset",user.Id,ct);
        return result.Succeeded?Results.Ok(new { message="Password updated." }):Results.ValidationProblem(new Dictionary<string,string[]> {
            ["password"]=result.Errors.Select(e=>e.Description).ToArray() });
    } catch (FormatException) { return Results.Problem(statusCode:400,title:"Invalid reset request."); }
}).AllowAnonymous().RequireRateLimiting("auth");
auth.MapPost("/login",async (LoginInput input,UserManager<AppUser> users,SignInManager<AppUser> signIn) => {
    if (string.IsNullOrWhiteSpace(input.Email) || string.IsNullOrWhiteSpace(input.Password)) return Results.Problem(statusCode:401,title:"Invalid credentials.");
    var user=await users.FindByEmailAsync(input.Email.Trim().ToLowerInvariant());
    if (user is null || !user.IsActive) return Results.Problem(statusCode:401,title:"Invalid credentials.");
    var status=await signIn.PasswordSignInAsync(user,input.Password,input.RememberMe,lockoutOnFailure:true);
    return status.Succeeded ? Results.Ok(new { message="Signed in" }) : Results.Problem(statusCode:401,title:"Invalid credentials or account locked.");
}).AllowAnonymous().RequireRateLimiting("auth");
auth.MapPost("/logout",async (SignInManager<AppUser> manager) => { await manager.SignOutAsync(); return Results.NoContent(); }).RequireAuthorization();
auth.MapGet("/me",async (ClaimsPrincipal user,UserManager<AppUser> users) => {
    var account=user.Identity?.IsAuthenticated == true ? await users.GetUserAsync(user) : null;
    return Results.Ok(new { authenticated = account is not null,
        id=account?.Id,email=account?.Email,firstName=account?.FirstName,lastName=account?.LastName,
        roles=account is null ? Array.Empty<string>() : user.FindAll(ClaimTypes.Role).Select(r=>r.Value).ToArray() });
}).AllowAnonymous();
auth.MapPost("/delete-account",async (PasswordConfirmInput input,ClaimsPrincipal principal,UserManager<AppUser> users,SignInManager<AppUser> signIn,AccountAdministration accounts,CancellationToken ct) => {
    var u=await users.GetUserAsync(principal);if(u is null)return Results.Unauthorized();
    if(!await users.CheckPasswordAsync(u,input.Password))return Results.Problem(statusCode:403,title:"Password confirmation failed.");
    var result=await accounts.Change(u.Id,u.Id,"delete",null,ct,allowSelf:true);
    if(result is not null)return result;
    await signIn.SignOutAsync();return Results.NoContent();
}).RequireAuthorization().RequireRateLimiting("auth");

var publicApi=api.MapGroup("");
publicApi.MapGet("/scholarships",async (string? search,string? provider,string? deadline,string? region,string? course,string? year,int? page,int? pageSize,
    SearchScholarshipsHandler handler,IHostEnvironment env,ClaimsPrincipal user,CancellationToken ct) =>
    Results.Ok(await handler.Handle(search,provider,page??1,pageSize??20,env.IsDevelopment(),ct,deadline,region,course,year,
        user.IsInRole("Student") && !user.IsInRole("Osas") && !user.IsInRole("Admin") ? UserId(user) : null))).AllowAnonymous();
publicApi.MapGet("/scholarships/{id}",async (string id,IPortalRepository repo,IHostEnvironment env,CancellationToken ct) =>
    await repo.FindScholarship(id,env.IsDevelopment(),ct) is { } item ? Results.Ok(item) : Results.NotFound()).AllowAnonymous();
publicApi.MapGet("/announcements",async (string? search,string? category,int? page,int? pageSize,IPortalRepository repo,IHostEnvironment env,CancellationToken ct) =>
    Results.Ok(await repo.SearchAnnouncements(search,category,Math.Clamp(page??1,1,10000),Math.Clamp(pageSize??20,1,50),env.IsDevelopment(),ct))).AllowAnonymous();
publicApi.MapPost("/eligibility/check",async (EligibilityRequest input,EligibilityHandler handler,IHostEnvironment env,CancellationToken ct) => {
    if (input.YearLevel.Length>30 || input.Field.Length>30) return Invalid("profile","Invalid screening answers.");
    var result=await handler.Handle(input,env.IsDevelopment(),ct);return result is null? Results.NotFound():Results.Ok(result);
}).AllowAnonymous().RequireRateLimiting("eligibility");

// No wizard answer is persisted; rate limiting reduces automated probing.
publicApi.MapPost("/eligibility/screen",async (EligibilityWizardInput input,EligibilityWizardHandler handler,IHostEnvironment env,CancellationToken ct) => {
    if (!EligibilityScreening.IsValid(input)) return Invalid("answers","Review the questionnaire answers and numeric ranges.");
    return Results.Ok(await handler.Handle(input,env.IsDevelopment(),ct));
}).AllowAnonymous().RequireRateLimiting("eligibility");

var student=api.MapGroup("").RequireAuthorization("StudentOnly");
student.MapGet("/tracked/scholarships",async (string? search,string? stage,int? page,int? pageSize,ClaimsPrincipal user,IPortalRepository repo,CancellationToken ct)=>{
    TrackingStage? filter=null;
    if(!string.IsNullOrWhiteSpace(stage) && stage!="all") {
        if(!Enum.TryParse<TrackingStage>(stage,true,out var parsed) || !Enum.IsDefined(parsed) || parsed==TrackingStage.Interested) return Invalid("stage","Invalid tracking stage.");
        filter=parsed;
    }
    return Results.Ok(await repo.SearchTrackedScholarships(UserId(user)!,search,filter,page??1,pageSize??12,ct));
});
student.MapGet("/tracked",async (ClaimsPrincipal user,IPortalRepository repo,CancellationToken ct) =>
    Results.Ok(await repo.GetTracking(UserId(user)!,ct)));
student.MapPut("/tracked/{id:guid}",async (Guid id,StageInput input,ClaimsPrincipal user,IPortalRepository repo,CancellationToken ct) => {
    if(!Enum.TryParse<TrackingStage>(input.Stage,true,out var stage) || !Enum.IsDefined(stage))return Invalid("stage","Invalid tracking stage.");
    return await repo.PutTracking(UserId(user)!,id,stage,ct)? Results.NoContent():Results.NotFound();
});
student.MapDelete("/tracked/{id:guid}",async (Guid id,ClaimsPrincipal user,IPortalRepository repo,CancellationToken ct) => {
    await repo.DeleteTracking(UserId(user)!,id,ct);return Results.NoContent();
});
student.MapGet("/profile",async (ClaimsPrincipal user,IPortalRepository repo,CancellationToken ct) =>
    Results.Ok(await repo.GetProfile(UserId(user)!,ct)));
student.MapPut("/profile",async (ProfileInput input,ClaimsPrincipal user,IPortalRepository repo,CancellationToken ct) => {
    if (input.YearLevel is null || input.StudyField is null || input.YearLevel.Length>30 || input.StudyField.Length>60 ||
        (input.EmailForReminders?.Length??0)>254) return Invalid("profile","Invalid profile fields.");
    if(input.ReminderConsent && (string.IsNullOrWhiteSpace(input.EmailForReminders) ||
        !string.Equals(input.EmailForReminders.Trim(),user.FindFirstValue(ClaimTypes.Email),StringComparison.OrdinalIgnoreCase)))
        return Invalid("emailForReminders","Use your verified account email for reminders.");
    await repo.SaveProfile(UserId(user)!,input,ct);return Results.NoContent();
});
student.MapDelete("/profile",async (ClaimsPrincipal user,IPortalRepository repo,CancellationToken ct) => {
    await repo.DeleteProfile(UserId(user)!,ct);return Results.NoContent();
});
student.MapGet("/requirements/{id:guid}",async (Guid id,ClaimsPrincipal user,IPortalRepository repo,CancellationToken ct) =>
    Results.Ok(await repo.GetRequirements(UserId(user)!,id,ct)));
student.MapPatch("/requirements/{id:guid}", async (Guid id, ChecklistBatchInput input, ClaimsPrincipal user, IPortalRepository repo, CancellationToken ct) => {
    if(input.Items is null || input.Items.Count is < 1 or > 50 || input.Items.Keys.Any(key=>string.IsNullOrWhiteSpace(key)||key.Length>300))
        return Invalid("items","Choose between 1 and 50 valid checklist items.");
    return await repo.PutRequirements(UserId(user)!,id,input.Items,ct)?Results.NoContent():Results.NotFound();
});
student.MapPut("/requirements/{id:guid}",async (Guid id,RequirementInput input,ClaimsPrincipal user,IPortalRepository repo,CancellationToken ct) => {
    if(string.IsNullOrWhiteSpace(input.Requirement) || input.Requirement.Length>300)return Invalid("requirement","Invalid requirement.");
    return await repo.PutRequirement(UserId(user)!,id,input.Requirement,input.Completed,ct)
        ? Results.NoContent() : Results.NotFound();
});
student.MapGet("/account/export",async (ClaimsPrincipal user,IPortalRepository repo,CancellationToken ct) => {
    var id=UserId(user)!;
    return Results.Ok(new { userId=id,profile=await repo.GetProfile(id,ct),tracking=await repo.GetTracking(id,ct) });
});

var osas=api.MapGroup("/osas").RequireAuthorization("OsasOnly");
osas.MapGet("/scholarships",async (int? page,int? pageSize,ClaimsPrincipal user,IPortalRepository repo,CancellationToken ct) =>
    Results.Ok(await repo.AdminScholarships(Math.Clamp(page??1,1,10000),Math.Clamp(pageSize??20,1,50),ct,UserId(user)!)));
osas.MapGet("/scholarships/{id:guid}", async (Guid id,ClaimsPrincipal user,ScholarHubDbContext db,CancellationToken ct) => {
    var coordinatorId=UserId(user);
    var item=await db.Scholarships.AsNoTracking().FirstOrDefaultAsync(s=>s.Id==id && s.CoordinatorId==coordinatorId,ct);
    return item is null?Results.NotFound():Results.Ok(await db.Scholarships.AsNoTracking().Where(s=>s.Id==id)
        .Select(s=>new {s.Id,s.Name,s.Provider,s.ProviderKey,s.Type,s.Audience,s.Description,s.OfficialUrl,s.DeadlineAtUtc,s.EligibilityToConfirm,s.Requirements,s.BenefitAmount,s.BenefitDuration,s.ReturnService,s.ApplicationSteps,s.Region}).SingleAsync(ct));
});
osas.MapDelete("/scholarships/{id:guid}", async (Guid id, ClaimsPrincipal actor, ScholarHubDbContext db, CancellationToken ct) => {
    var record=await db.Scholarships.FindAsync([id],ct); if(record is null)return Results.NotFound();
    if(record.CoordinatorId!=UserId(actor))return Results.Forbid();
    if(record.Status!=PublicationStatus.Draft)return Results.Problem(statusCode:409,title:"Only drafts can be deleted. Archive published scholarships to preserve their history.");
    if(await db.StudentQuestions.AnyAsync(q=>q.ScholarshipId==id,ct) || await db.Announcements.AnyAsync(a=>a.ScholarshipId==id,ct) || await db.Tracking.AnyAsync(t=>t.ScholarshipId==id,ct))
        return Results.Problem(statusCode:409,title:"This scholarship has linked records. Archive it instead.");
    db.Scholarships.Remove(record);db.AuditLogs.Add(new AuditLogEntry { ActorId=UserId(actor)!,Action="scholarship.deleted",ResourceId=id.ToString() });
    await db.SaveChangesAsync(ct);return Results.NoContent();
});
osas.MapPost("/scholarships",async (ScholarshipInput input,ClaimsPrincipal user,IPortalRepository repo,IValidator<ScholarshipInput> validator,CancellationToken ct) => {
    var invalid=await Validate(input,validator,ct);if(invalid is not null)return invalid;
    return Results.Created("/api/osas/scholarships",await repo.CreateScholarship(input,UserId(user)!,ct));
});
osas.MapPut("/scholarships/{id:guid}",async (Guid id,ScholarshipInput input,ClaimsPrincipal user,IPortalRepository repo,IValidator<ScholarshipInput> validator,CancellationToken ct) => {
    var invalid=await Validate(input,validator,ct);if(invalid is not null)return invalid;
    try { var updated=await repo.EditScholarship(id,input,UserId(user)!,ct);
    return updated is null?Results.NotFound():Results.Ok(updated); }
    catch(InvalidOperationException e) { return Results.Problem(statusCode:409,title:e.Message); }
    catch(UnauthorizedAccessException) { return Results.Forbid(); }
});
osas.MapPost("/scholarships/{id:guid}/{action}",async (Guid id,string action,ClaimsPrincipal user,IPortalRepository repo,CancellationToken ct) => {
    if (action is not ("review" or "publish" or "archive")) return Results.NotFound();
    try { var result=await repo.TransitionScholarship(id,action,UserId(user)!,ct);
        return result is null?Results.NotFound():Results.Ok(result); }
    catch (InvalidOperationException error) { return Results.Problem(statusCode:409,title:error.Message); }
    catch (UnauthorizedAccessException) { return Results.Forbid(); }
});
osas.MapPost("/announcements",async (AnnouncementInput input,ClaimsPrincipal user,IPortalRepository repo,ScholarHubDbContext db,RealtimePublisher realtime,IValidator<AnnouncementInput> validator,CancellationToken ct) => {
    var invalid=await Validate(input,validator,ct);if(invalid is not null)return invalid;
    try {
        var published = await repo.PublishAnnouncement(input,UserId(user)!,ct);
        if (Guid.TryParse(input.ScholarshipId, out var scholarshipId)) {
            var recipients = await db.Tracking.AsNoTracking().Where(t => t.ScholarshipId == scholarshipId).Select(t => t.UserId).Distinct().ToListAsync(ct);
            foreach (var recipient in recipients) _ = realtime.NotificationChanged(recipient, CancellationToken.None);
        }
        return Results.Created("/api/announcements",published);
    }
    catch(ArgumentException e) { return Results.Problem(statusCode:400,title:e.Message); }
    catch(UnauthorizedAccessException) { return Results.Forbid(); }
});
var adminScholarships=api.MapGroup("/admin/scholarships").RequireAuthorization("AdminOnly");
adminScholarships.MapGet("/{id:guid}", async (Guid id,ScholarHubDbContext db,CancellationToken ct) => {
    var item=await db.Scholarships.AsNoTracking().Where(s=>s.Id==id)
        .Select(s=>new {s.Id,s.Name,s.Provider,s.ProviderKey,s.Type,s.Audience,s.Description,s.OfficialUrl,s.DeadlineAtUtc,s.EligibilityToConfirm,s.Requirements,s.BenefitAmount,s.BenefitDuration,s.ReturnService,s.ApplicationSteps,s.Region}).SingleOrDefaultAsync(ct);
    return item is null?Results.NotFound():Results.Ok(item);
});
adminScholarships.MapPut("/{id:guid}", async (Guid id,ScholarshipInput input,ClaimsPrincipal actor,ScholarHubDbContext db,IValidator<ScholarshipInput> validator,CancellationToken ct) => {
    var invalid=await Validate(input,validator,ct);if(invalid is not null)return invalid;
    var record=await db.Scholarships.FindAsync([id],ct);if(record is null)return Results.NotFound();
    try { record.Edit(input.Name,input.Provider,input.ProviderKey,input.Type,input.Audience,input.Description,input.OfficialUrl,input.DeadlineAt,input.EligibilityToConfirm,input.Requirements,input.BenefitAmount,input.BenefitDuration,input.ReturnService,input.ApplicationSteps);record.SetRegion(input.Region); }
    catch(InvalidOperationException error){return Results.Problem(statusCode:409,title:error.Message);}
    db.AuditLogs.Add(new AuditLogEntry {ActorId=UserId(actor)!,Action="scholarship.admin-edited",ResourceId=id.ToString()});
    await db.SaveChangesAsync(ct);return Results.NoContent();
});
adminScholarships.MapPost("/{id:guid}/archive", async (Guid id,ClaimsPrincipal actor,ScholarHubDbContext db,CancellationToken ct) => {
    var record=await db.Scholarships.FindAsync([id],ct);if(record is null)return Results.NotFound();
    record.Archive();db.AuditLogs.Add(new AuditLogEntry {ActorId=UserId(actor)!,Action="scholarship.admin-archived",ResourceId=id.ToString()});
    await db.SaveChangesAsync(ct);return Results.NoContent();
});
api.MapAccountAdministration();
api.MapOperations();
api.MapAnnouncementThreads();
if (!app.Environment.IsDevelopment()) app.MapFallbackToFile("index.html");
app.Run();

public sealed record ConfirmEmailPinInput(string Email,string Code);
public sealed record ForgotPasswordInput(string Email);
public sealed record ResetPasswordInput(string UserId,string Token,string Password);
public sealed record RegisterInput(string FirstName,string LastName,string Email,string Password);
public sealed record LoginInput(string Email,string Password,bool RememberMe = false);
public sealed record StageInput(string Stage);
public sealed record PasswordConfirmInput(string Password);
public sealed record ChecklistBatchInput(Dictionary<string,bool> Items);
public sealed record RequirementInput(string Requirement,bool Completed);
public sealed record GuideChecklistInput(string Item,bool Completed);
public sealed record RoleInput(string Role);

public partial class Program { }
