using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using ScholarHub.Domain;
using ScholarHub.Infrastructure;

// All account access changes share a PostgreSQL transaction lock, including self-deletion.
// The active-admin invariant is checked after taking the lock, never from stale cookie claims.
public sealed class AccountAdministration(ScholarHubDbContext db, UserManager<AppUser> users)
{
    public static readonly string[] Roles = ["Student", "Osas", "Admin"];
    private static IResult Failure(string title, int status = 409) => Results.Problem(statusCode: status, title: title);
    private static IResult? Check(IdentityResult result) => result.Succeeded ? null : Failure(string.Join(" ", result.Errors.Select(x => x.Description)));

    public async Task<IResult?> Change(string actorId, string id, string action, string? role, CancellationToken ct, bool allowSelf = false)
    {
        if (!new[] { "role", "remove-role", "deactivate", "reactivate", "lock", "unlock", "delete" }.Contains(action)) return Failure("Unknown account action.", 400);
        if (action is "role" or "remove-role" && !Roles.Contains(role)) return Failure("Invalid role.", 400);
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await db.Database.ExecuteSqlRawAsync("SELECT pg_advisory_xact_lock(73482061103)", ct);
        var actor = await users.FindByIdAsync(actorId);
        if (actor is null) return Results.Unauthorized();
        await db.Entry(actor).ReloadAsync(ct);
        if (db.Entry(actor).State == EntityState.Detached || !actor.IsActive || await users.IsLockedOutAsync(actor)) return Results.Unauthorized();
        if (!(allowSelf && actorId == id && action == "delete") && !await users.IsInRoleAsync(actor, "Admin")) return Results.Forbid();
        var target = await users.FindByIdAsync(id);
        if (target is null) return Results.NotFound();
        await db.Entry(target).ReloadAsync(ct);
        if (db.Entry(target).State == EntityState.Detached) return Results.NotFound();
        if (id == actorId && !allowSelf && action is not ("unlock" or "reactivate")) return Failure("You cannot change your own role or disable, lock, or delete your own account.");
        var currentRoles = await users.GetRolesAsync(target);
        var removesAdmin = action is "delete" or "deactivate" or "lock" || (action == "role" && role != "Admin") || (action == "remove-role" && role == "Admin");
        if (currentRoles.Contains("Admin") && removesAdmin)
        {
            var now = DateTimeOffset.UtcNow;
            var otherActiveAdmins = await (from account in db.Users join membership in db.UserRoles on account.Id equals membership.UserId
                join r in db.Roles on membership.RoleId equals r.Id
                where r.Name == "Admin" && account.Id != id && account.IsActive && account.EmailConfirmed && (account.LockoutEnd == null || account.LockoutEnd <= now)
                select account.Id).AnyAsync(ct);
            if (!otherActiveAdmins) return Failure("The last active administrator must remain active and retain their administrator role.");
        }
        IResult? error;
        if (action == "role")
        {
            if ((error = Check(await users.RemoveFromRolesAsync(target, currentRoles))) is not null) return error;
            if ((error = Check(await users.AddToRoleAsync(target, role!))) is not null) return error;
        }
        else if (action == "remove-role")
        {
            if (!currentRoles.Contains(role!)) return Failure("The account does not have that role.");
            if (currentRoles.Count == 1) return Failure("Assign a replacement role; accounts must keep a role.");
            if ((error = Check(await users.RemoveFromRoleAsync(target, role!))) is not null) return error;
        }
        else if (action is "deactivate" or "reactivate")
        {
            target.IsActive = action == "reactivate";
            if ((error = Check(await users.UpdateAsync(target))) is not null) return error;
        }
        else if (action is "lock" or "unlock")
        {
            if ((error = Check(await users.SetLockoutEnabledAsync(target, true))) is not null) return error;
            if ((error = Check(await users.SetLockoutEndDateAsync(target, action == "lock" ? DateTimeOffset.UtcNow.AddHours(24) : null))) is not null) return error;
            if (action == "unlock" && (error = Check(await users.ResetAccessFailedCountAsync(target))) is not null) return error;
        }
        if (action == "delete")
        {
            if ((error = Check(await users.DeleteAsync(target))) is not null) return error;
        }
        else if ((error = Check(await users.UpdateSecurityStampAsync(target))) is not null) return error;
        db.AuditLogs.Add(new AuditLogEntry { ActorId = actorId, Action = "account." + action, ResourceId = id + (role is null ? "" : ":" + role) });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        return null;
    }

    public async Task<IResult> CreateOfficer(CreateOfficerInput input, string actorId, IConfiguration config, IEmailDelivery email, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(input.FirstName) || input.FirstName.Trim().Length > 64 || string.IsNullOrWhiteSpace(input.LastName) || input.LastName.Trim().Length > 64 ||
            string.IsNullOrWhiteSpace(input.Email) || input.Email.Length > 254 || !System.Net.Mail.MailAddress.TryCreate(input.Email.Trim(), out var address) || address.Address != input.Email.Trim())
            return Failure("Enter valid names and an email address.", 400);
        if (!config.GetValue<bool>("Email:Enabled") || !Uri.TryCreate(config["Site:PublicUrl"], UriKind.Absolute, out var site) || (site.Scheme != "https" && !site.IsLoopback))
            return Failure("Configure email delivery and a secure public site URL before inviting officers.");
        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        await db.Database.ExecuteSqlRawAsync("SELECT pg_advisory_xact_lock(73482061103)", ct);
        var actor = await users.FindByIdAsync(actorId);
        if (actor is null) return Results.Forbid();
        await db.Entry(actor).ReloadAsync(ct);
        if (db.Entry(actor).State == EntityState.Detached || !actor.IsActive || await users.IsLockedOutAsync(actor) || !await users.IsInRoleAsync(actor, "Admin")) return Results.Forbid();
        var account = new AppUser { UserName = address.Address, Email = address.Address, FirstName = input.FirstName.Trim(), LastName = input.LastName.Trim(), EmailConfirmed = true };
        // No administrator-supplied password and no secret returned to the browser.
        var created = await users.CreateAsync(account, Convert.ToBase64String(RandomNumberGenerator.GetBytes(48)) + "aA1!");
        if (Check(created) is { } createError) return createError;
        if (Check(await users.AddToRoleAsync(account, "Osas")) is { } roleError) return roleError;
        db.AuditLogs.Add(new AuditLogEntry { ActorId = actorId, Action = "account.officer-created", ResourceId = account.Id });
        await db.SaveChangesAsync(ct);
        await transaction.CommitAsync(ct);
        var token = WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(await users.GeneratePasswordResetTokenAsync(account)));
        var link = $"{site.ToString().TrimEnd('/')}/reset-password?userId={Uri.EscapeDataString(account.Id)}&token={Uri.EscapeDataString(token)}";
        try { await email.Send(account.Email, "Your ScholarHub OSAS account", $"An administrator invited you to ScholarHub. Set your password to sign in: {link}", ct); }
        catch (Exception ex) when (ex is not OperationCanceledException) { return Results.Created($"/api/admin/users/{account.Id}", new { account.Id, message = "Officer created, but the invitation could not be delivered. Use Forgot password to send a new link." }); }
        return Results.Created($"/api/admin/users/{account.Id}", new { account.Id, message = "Officer created. A password setup link was sent by email." });
    }
}

public sealed record CreateOfficerInput(string FirstName, string LastName, string Email);
public sealed record AccountActionInput(string Action);
public sealed record AccountProfileInput(string FirstName, string LastName);
public sealed record ChangePasswordInput(string CurrentPassword, string NewPassword);

public static class AccountEndpoints
{
    private static string Id(ClaimsPrincipal user) => user.FindFirstValue(ClaimTypes.NameIdentifier)!;
    public static void MapAccountAdministration(this RouteGroupBuilder api)
    {
        var admin = api.MapGroup("/admin").RequireAuthorization("AdminOnly");
        admin.MapGet("/users", async (string? search, int? page, int? pageSize, ScholarHubDbContext db, UserManager<AppUser> users, CancellationToken ct) => {
            var query = db.Users.AsNoTracking();
            if (!string.IsNullOrWhiteSpace(search)) { var term = search.Trim().ToLower(); query = query.Where(x => (x.Email != null && x.Email.ToLower().Contains(term)) || x.FirstName.ToLower().Contains(term) || x.LastName.ToLower().Contains(term)); }
            var total = await query.CountAsync(ct); var number = Math.Clamp(page ?? 1, 1, 10000); var size = Math.Clamp(pageSize ?? 10, 1, 50);
            var rows = await query.OrderBy(x => x.Email).ThenBy(x => x.Id).Skip((number - 1) * size).Take(size).ToListAsync(ct);
            var items = new List<object>();
            foreach (var account in rows) items.Add(new { account.Id, account.Email, account.FirstName, account.LastName, account.EmailConfirmed, account.IsActive, IsLocked = await users.IsLockedOutAsync(account), Roles = await users.GetRolesAsync(account) });
            return Results.Ok(new { items, total, page = number, pageSize = size });
        });
        admin.MapPost("/officers", (CreateOfficerInput input, ClaimsPrincipal actor, AccountAdministration accounts, IConfiguration config, IEmailDelivery email, CancellationToken ct) => accounts.CreateOfficer(input, Id(actor), config, email, ct));
        admin.MapPut("/users/{id}/role", async (string id, RoleInput input, ClaimsPrincipal actor, AccountAdministration accounts, CancellationToken ct) => await accounts.Change(Id(actor), id, "role", input.Role, ct) ?? Results.NoContent());
        admin.MapPost("/users/{id}/roles", async (string id, RoleInput input, ClaimsPrincipal actor, AccountAdministration accounts, CancellationToken ct) => await accounts.Change(Id(actor), id, "role", input.Role, ct) ?? Results.NoContent());
        admin.MapDelete("/users/{id}/roles/{role}", async (string id, string role, ClaimsPrincipal actor, AccountAdministration accounts, CancellationToken ct) => await accounts.Change(Id(actor), id, "remove-role", role, ct) ?? Results.NoContent());
        admin.MapPost("/users/{id}/status", async (string id, AccountActionInput input, ClaimsPrincipal actor, AccountAdministration accounts, CancellationToken ct) => await accounts.Change(Id(actor), id, input.Action is "deactivate" or "reactivate" ? input.Action : "invalid", null, ct) ?? Results.NoContent());
        admin.MapPost("/users/{id}/lock", async (string id, ClaimsPrincipal actor, AccountAdministration accounts, CancellationToken ct) => await accounts.Change(Id(actor), id, "lock", null, ct) ?? Results.NoContent());
        admin.MapDelete("/users/{id}/lock", async (string id, ClaimsPrincipal actor, AccountAdministration accounts, CancellationToken ct) => await accounts.Change(Id(actor), id, "unlock", null, ct) ?? Results.NoContent());
        admin.MapDelete("/users/{id}", async (string id, ClaimsPrincipal actor, AccountAdministration accounts, CancellationToken ct) => await accounts.Change(Id(actor), id, "delete", null, ct) ?? Results.NoContent());
        admin.MapGet("/audit", (int? page, ScholarHub.Application.IPortalRepository repo, CancellationToken ct) => repo.GetAudit(Math.Clamp(page ?? 1, 1, 10000), 30, ct));
        admin.MapGet("/activity", async (ScholarHubDbContext db, CancellationToken ct) => {
            var officerIds = from u in db.UserRoles join r in db.Roles on u.RoleId equals r.Id where r.Name == "Osas" select u.UserId;
            return Results.Ok(await db.AuditLogs.AsNoTracking().Where(a => officerIds.Contains(a.ActorId)).OrderByDescending(a => a.AtUtc).Take(8).ToListAsync(ct));
        });
        admin.MapGet("/settings", (IConfiguration config) => Results.Ok(new { emailEnabled = config.GetValue<bool>("Email:Enabled"), publicUrl = config["Site:PublicUrl"], passwordMinimumLength = 12, lockoutMinutes = 15, failedAttempts = 5, sessionHours = 8 }));
        var account = api.MapGroup("/account").RequireAuthorization();
        account.MapPut("/profile", async (AccountProfileInput input, ClaimsPrincipal actor, UserManager<AppUser> users, ScholarHub.Application.IPortalRepository repo, CancellationToken ct) => {
            if (string.IsNullOrWhiteSpace(input.FirstName) || input.FirstName.Length > 64 || string.IsNullOrWhiteSpace(input.LastName) || input.LastName.Length > 64) return Results.Problem(statusCode: 400, title: "Names must contain 1–64 characters.");
            var user = await users.GetUserAsync(actor); if (user is null) return Results.Unauthorized();
            user.FirstName = input.FirstName.Trim(); user.LastName = input.LastName.Trim();
            var result = await users.UpdateAsync(user); if (!result.Succeeded) return Results.Conflict();
            await repo.Audit(user.Id, "account.profile-updated", user.Id, ct); return Results.NoContent();
        });
        account.MapPost("/password", async (ChangePasswordInput input, ClaimsPrincipal actor, UserManager<AppUser> users, SignInManager<AppUser> signIn, ScholarHub.Application.IPortalRepository repo, CancellationToken ct) => {
            var user = await users.GetUserAsync(actor); if (user is null) return Results.Unauthorized();
            var result = await users.ChangePasswordAsync(user, input.CurrentPassword, input.NewPassword);
            if (!result.Succeeded) return Results.ValidationProblem(new Dictionary<string, string[]> { ["password"] = result.Errors.Select(x => x.Description).ToArray() });
            await repo.Audit(user.Id, "account.password-changed", user.Id, ct);
            await signIn.RefreshSignInAsync(user); return Results.NoContent();
        }).RequireRateLimiting("auth");
    }
}
