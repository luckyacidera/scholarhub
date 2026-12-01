using ScholarHub.Infrastructure;
using Xunit;

namespace ScholarHub.Api.Tests;

public sealed class ConfirmationEmailTests
{
    [Fact]
    public async Task ConfirmationIncludesHtmlAndPlainTextWithLeadingZeroes()
    {
        var delivery = new CapturingDelivery();
        await new EmailPinSender(delivery).SendConfirmationCode("student@example.com", "000123", CancellationToken.None);
        Assert.Contains("000123", delivery.Text);
        Assert.Contains("000123", delivery.Html);
        Assert.Contains("ScholarHub", delivery.Html);
        Assert.Contains("10 minutes", delivery.Html);
        Assert.Contains("user-select:all", delivery.Html);
        Assert.Contains("paste them on the confirmation page", delivery.Text);
    }

    [Fact]
    public void HtmlEncodesDynamicContent()
    {
        var html = ConfirmationEmailTemplate.Render("<script>alert(1)</script>");
        Assert.DoesNotContain("<script>", html);
        Assert.Contains("&lt;script&gt;", html);
    }

    private sealed class CapturingDelivery : IEmailDelivery
    {
        public string Text { get; private set; } = "";
        public string Html { get; private set; } = "";
        public Task Send(string recipient, string subject, string body, CancellationToken cancellationToken, string? htmlBody = null)
        {
            Text = body;
            Html = htmlBody ?? "";
            return Task.CompletedTask;
        }
    }
}
