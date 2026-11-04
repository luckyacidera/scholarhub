using ScholarHub.Domain;
using Xunit;

namespace ScholarHub.Domain.Tests;

public sealed class OperationsTests
{
    [Fact]
    public void Question_can_be_answered_once()
    {
        var question = StudentQuestion.Ask("student-1",Guid.NewGuid(),"Requirements", "Which official document is needed?");
        Assert.Equal(StudentQuestionStatus.Open,question.Status);
        question.Answer("osas-1","Check the latest official program guidelines.");
        Assert.Equal(StudentQuestionStatus.Answered,question.Status);
        Assert.NotNull(question.RepliedAtUtc);
        Assert.Throws<InvalidOperationException>(()=>question.Answer("osas-2","Another reply"));
    }

    [Fact]
    public void Scholarship_program_details_clear_verification_when_edited()
    {
        var item=Scholarship.Create("Sample scholarship","Agency","ched","Merit","general",
            "Example text","https://ched.gov.ph",null,[],[],true,
            "Amount not confirmed","One academic year","Refer to official terms",["Contact the office"]);
        Assert.Equal("One academic year",item.BenefitDuration);
        item.SubmitReview();item.VerifyAndPublish("osas-1");
        item.Edit("Updated scholarship","Agency","ched","Merit","general","Updated",
            "https://ched.gov.ph",null,[],[],"Updated benefit",null,null,[]);
        Assert.Equal(PublicationStatus.Draft,item.Status);
        Assert.Null(item.VerifiedBy);
        Assert.Equal("Updated benefit",item.BenefitAmount);
    }
}
