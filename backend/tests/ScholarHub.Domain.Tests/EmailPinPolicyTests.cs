using ScholarHub.Domain;
using Xunit;

namespace ScholarHub.Domain.Tests;

public sealed class EmailPinPolicyTests
{
    [Fact]
    public void GeneratedPinHasExactlySixDigits()
    {
        for (var i = 0; i < 50; i++) Assert.True(EmailPinPolicy.IsWellFormed(EmailPinPolicy.NewCode()));
    }

    [Fact]
    public void ExpiredPinOrFiveAttemptsCannotBeUsed()
    {
        var now = DateTimeOffset.UtcNow;
        Assert.False(EmailPinPolicy.CanAttempt(now, 0, now));
        Assert.False(EmailPinPolicy.CanAttempt(now.AddMinutes(5), 5, now));
        Assert.True(EmailPinPolicy.CanAttempt(now.AddMinutes(5), 4, now));
    }

    [Fact]
    public void PinResendRequiresOneMinute()
    {
        var now = DateTimeOffset.UtcNow;
        Assert.False(EmailPinPolicy.CanResend(now.AddSeconds(-30), now));
        Assert.True(EmailPinPolicy.CanResend(now.AddSeconds(-60), now));
    }
}
