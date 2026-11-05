using ScholarHub.Domain;
using System.Net.Mail;
using FluentValidation;
using ScholarHub.Application;

public sealed class ScholarshipInputValidator : AbstractValidator<ScholarshipInput>
{
    public ScholarshipInputValidator()
    {
        RuleFor(x=>x.Name).NotEmpty().MaximumLength(180);
        RuleFor(x=>x.Provider).NotEmpty().MaximumLength(120);
        RuleFor(x=>x.ProviderKey).NotEmpty().MaximumLength(30);
        RuleFor(x=>x.Description).NotEmpty().MaximumLength(5000);
        RuleFor(x=>x.Type).MaximumLength(80);
        RuleFor(x=>x.Audience).Must(x=>x is "general" or "incoming" or "stem" or "ofw");
        RuleFor(x=>x.Region).Must(x=>x is "Nationwide" or "NCR" or "CAR" or "Region I" or "Region II" or "Region III" or "Region IV-A" or "MIMAROPA" or "Region V" or "Region VI" or "Region VII" or "Region VIII" or "Region IX" or "Region X" or "Region XI" or "Region XII" or "Caraga" or "BARMM")
            .WithMessage("Choose a listed scholarship location.");
        RuleFor(x=>x.OfficialUrl).Must(x=>Uri.TryCreate(x,UriKind.Absolute,out var u) && u.Scheme=="https" && u.UserInfo.Length==0)
            .WithMessage("Use an official HTTPS URL.");
        RuleFor(x=>x.EligibilityToConfirm).NotNull().Must(x=>x.Count<=20);
        RuleForEach(x=>x.EligibilityToConfirm).NotEmpty().MaximumLength(288);
        RuleFor(x=>x.BenefitAmount).MaximumLength(160);
        RuleFor(x=>x.BenefitDuration).MaximumLength(160);
        RuleFor(x=>x.ReturnService).MaximumLength(1000);
        RuleFor(x=>x.ApplicationSteps).Must(x=>x is null || x.Count<=12);
        RuleForEach(x=>x.ApplicationSteps).NotEmpty().MaximumLength(300);
        RuleFor(x=>x.Requirements).NotNull().Must(x=>x.Count<=30);
        RuleForEach(x=>x.Requirements).NotEmpty().MaximumLength(300);
    }
}
public sealed class AnnouncementInputValidator : AbstractValidator<AnnouncementInput>
{
    public AnnouncementInputValidator()
    {
        RuleFor(x=>x.Title).NotEmpty().MaximumLength(200);
        RuleFor(x=>x.Provider).NotEmpty().MaximumLength(120);
        RuleFor(x=>x.Category).Must(x=>x is "intake" or "requirements" or "advisory");
        RuleFor(x=>x.Summary).NotEmpty().MaximumLength(1000);
        RuleFor(x=>x.Context).NotEmpty().MaximumLength(4000);
        RuleFor(x=>x.OfficialUrl).Must(x=>Uri.TryCreate(x,UriKind.Absolute,out var u) && u.Scheme=="https");
        RuleFor(x=>x.ToConfirm).NotNull().Must(x=>x.Count<=20);
        RuleFor(x=>x.SuggestedActions).NotNull().Must(x=>x.Count<=20);
    }
}

public sealed class RegisterInputValidator : AbstractValidator<RegisterInput>
{
    public RegisterInputValidator()
    {
        RuleFor(x => x.FirstName).NotEmpty().MaximumLength(64)
            .Must(x => x is not null && !x.Any(char.IsControl)).WithMessage("Enter a valid first name.");
        RuleFor(x => x.LastName).NotEmpty().MaximumLength(64)
            .Must(x => x is not null && !x.Any(char.IsControl)).WithMessage("Enter a valid last name.");
        RuleFor(x => x.Email).NotEmpty().MaximumLength(254)
            .Must(x => x is not null && MailAddress.TryCreate(x, out var address) && address.Address == x.Trim())
            .WithMessage("Enter a valid email address.");
        RuleFor(x => x.Password).NotEmpty().MinimumLength(12).MaximumLength(256)
            .Matches("[a-z]").WithMessage("Include a lowercase letter.")
            .Matches("[A-Z]").WithMessage("Include an uppercase letter.")
            .Matches("[0-9]").WithMessage("Include a number.")
            .Matches("[^A-Za-z0-9]").WithMessage("Include a symbol.");
    }
}

public sealed class ConfirmEmailPinInputValidator : AbstractValidator<ConfirmEmailPinInput>
{
    public ConfirmEmailPinInputValidator()
    {
        RuleFor(x => x.Email).NotEmpty().MaximumLength(254).EmailAddress();
        RuleFor(x => x.Code).Must(EmailPinPolicy.IsWellFormed)
            .WithMessage("Enter a six-digit confirmation code.");
    }
}

public sealed class QuestionInputValidator : AbstractValidator<QuestionInput>
{
    public QuestionInputValidator()
    {
        RuleFor(x=>x.ScholarshipId).NotEmpty();
        RuleFor(x=>x.Subject).NotEmpty().MaximumLength(160);
        RuleFor(x=>x.Message).NotEmpty().MaximumLength(2000);
    }
}
public sealed class QuestionReplyInputValidator : AbstractValidator<QuestionReplyInput>
{
    public QuestionReplyInputValidator() => RuleFor(x=>x.Reply).NotEmpty().MaximumLength(2000);
}
