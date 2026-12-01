using Xunit;
using ScholarHub.Application;

public sealed class OperationsValidationTests
{
    [Fact]
    public void Student_question_requires_message()
    {
        var validator=new QuestionInputValidator();
        var result=validator.Validate(new QuestionInput(Guid.NewGuid(),"Source", ""));
        Assert.False(result.IsValid);
    }
    [Fact]
    public void Officer_reply_must_not_be_empty()
    {
        var validator=new QuestionReplyInputValidator();
        Assert.False(validator.Validate(new QuestionReplyInput(" ")).IsValid);
    }
}
