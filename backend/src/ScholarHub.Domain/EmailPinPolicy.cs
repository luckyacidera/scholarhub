using System.Globalization;
using System.Security.Cryptography;

namespace ScholarHub.Domain;

public static class EmailPinPolicy
{
    public static readonly TimeSpan ValidFor = TimeSpan.FromMinutes(10);
    public static readonly TimeSpan ResendAfter = TimeSpan.FromSeconds(60);
    public const int MaximumFailures = 5;

    public static string NewCode() => RandomNumberGenerator.GetInt32(0, 1_000_000)
        .ToString("D6", CultureInfo.InvariantCulture);

    public static bool IsWellFormed(string? code) => code is { Length: 6 } &&
        code.All(c => c is >= '0' and <= '9');

    public static bool CanResend(DateTimeOffset? lastSentAtUtc, DateTimeOffset nowUtc) =>
        lastSentAtUtc is null || nowUtc - lastSentAtUtc.Value >= ResendAfter;

    public static bool CanAttempt(DateTimeOffset? expiresAtUtc, int failures, DateTimeOffset nowUtc) =>
        expiresAtUtc is not null && expiresAtUtc > nowUtc && failures < MaximumFailures;
}
