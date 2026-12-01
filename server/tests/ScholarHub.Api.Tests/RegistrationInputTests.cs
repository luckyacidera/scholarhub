using Xunit;

namespace ScholarHub.Api.Tests;

public sealed class RegistrationInputTests
{
    [Fact]
    public void RegistrationRequiresNamesAndStrongPassword()
    {
        var validator=new RegisterInputValidator();
        Assert.False(validator.Validate(new RegisterInput("", "", "test@example.com", "short")).IsValid);
        Assert.True(validator.Validate(new RegisterInput("Alex", "Reyes", "test@example.com", "LongSecure#1234")).IsValid);
    }

    [Theory]
    [InlineData("000001", true)]
    [InlineData("000000", true)]
    [InlineData("98765", false)]
    [InlineData("12345X", false)]
    public void VerificationCodeIsExactlySixDigits(string code,bool valid)
    {
        var validator=new ConfirmEmailPinInputValidator();
        Assert.Equal(valid,validator.Validate(new ConfirmEmailPinInput("test@example.com",code)).IsValid);
    }
}
