using ScholarHub.Domain;
using Xunit;

namespace ScholarHub.Domain.Tests;

public class ScholarshipTests
{
    [Fact]
    public void Publication_requires_review_and_an_officer()
    {
        var item = Scholarship.Create("Example", "Office", "ched", "Merit", "general",
            "Example text", "https://ched.gov.ph", null, [], []);
        Assert.Throws<InvalidOperationException>(() => item.VerifyAndPublish("officer-1"));
        item.SubmitReview();
        Assert.Throws<ArgumentException>(() => item.VerifyAndPublish(""));
        item.VerifyAndPublish("officer-1");
        Assert.Equal(PublicationStatus.Published, item.Status);
        Assert.NotNull(item.VerifiedAtUtc);
    }
    [Fact]
    public void Invalid_source_is_rejected()
    {
        Assert.Throws<ArgumentException>(() => Scholarship.Create("Example", "Office", "ched", "Merit",
            "general", "Example", "http://example.invalid", null, [], []));
    }
    [Fact]
    public void Editing_published_scholarship_removes_verification()
    {
        var item = Scholarship.Create("Example", "Office", "ched", "Merit", "general",
            "Example", "https://ched.gov.ph", null, [], []);
        item.SubmitReview(); item.VerifyAndPublish("officer");
        item.Edit("Changed", "Office", "ched", "Merit", "general", "Changed",
            "https://ched.gov.ph", null, [], []);
        Assert.Null(item.VerifiedAtUtc);
        Assert.Equal(PublicationStatus.Draft, item.Status);
    }
    [Fact]
    public void Checklist_items_are_restricted_to_published_criteria_and_documents()
    {
        var item = Scholarship.Create("Example", "Office", "ched", "Merit", "general",
            "Example", "https://ched.gov.ph", null,
            ["Enrolled in a covered institution"], ["Enrollment certificate"]);
        Assert.True(item.IsChecklistItem("eligibility:Enrolled in a covered institution"));
        Assert.True(item.IsChecklistItem("Enrollment certificate"));
        Assert.False(item.IsChecklistItem("eligibility:Enrollment certificate"));
        Assert.False(item.IsChecklistItem("Unlisted document"));
    }
}
