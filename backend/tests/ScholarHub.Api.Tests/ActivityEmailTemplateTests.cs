using ScholarHub.Infrastructure;
using Xunit;
namespace ScholarHub.Api.Tests;
public class ActivityEmailTemplateTests
{
    [Fact] public void DeadlineHasLocalDateCountdownSafeHtmlAndAppLink() {
        var email=ActivityEmailTemplate.Deadline("TES <script>",DateTimeOffset.Parse("2026-11-06T15:59:00Z"),DateTimeOffset.Parse("2026-11-03T23:00:00Z"),null,"https://scholarhub.example/scholarships?selected=test","https://scholarhub.example/app/profile");
        Assert.Contains("In 2 days",email.Text);Assert.Contains("PHT",email.Text);Assert.Contains("TES &lt;script&gt;",email.Html);Assert.DoesNotContain("TES <script>",email.Html);Assert.Contains("View scholarship",email.Html);
    }
    [Fact] public void PlanningDateDoesNotClaimAnOfficialApplicationClosingDate() {
        var email=ActivityEmailTemplate.Deadline("Test scholarship",DateTimeOffset.UtcNow.AddDays(3),DateTimeOffset.UtcNow,"Provisional planning deadline only","https://scholarhub.example/scholarships","https://scholarhub.example/app/profile");
        Assert.Contains("Preparation deadline",email.Text);Assert.Contains("not a confirmed provider",email.Text);
    }
    [Fact] public void ReplyEmailLinksToThreadAndDoesNotExposePrivateReplyText() {
        var email=ActivityEmailTemplate.Inquiry("Scholarship name","Income documents","https://scholarhub.example/app/questions/test","https://scholarhub.example/app/profile");
        Assert.Contains("Read and reply",email.Html);Assert.Contains("/app/questions/test",email.Html);Assert.Contains("Scholarship name",email.Text);
        Assert.Throws<InvalidOperationException>(()=>ActivityEmailTemplate.AppLink("http://public.example","/app"));
        Assert.Equal("http://localhost:5173/app",ActivityEmailTemplate.AppLink("http://localhost:5173/","/app"));
    }
}
