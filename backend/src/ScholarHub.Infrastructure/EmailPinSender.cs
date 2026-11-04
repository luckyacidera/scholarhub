namespace ScholarHub.Infrastructure;

/// <summary>Delivers a short-lived sign-up code; never logs or persists plaintext codes.</summary>
public sealed class EmailPinSender(IEmailDelivery sender)
{
    public Task SendConfirmationCode(string recipient,string code,CancellationToken ct) =>
        sender.Send(recipient,"Your ScholarHub email confirmation code",
            $"Your ScholarHub confirmation code is:\n{code}\n\nCopy the six digits and paste them on the confirmation page.\n\n"+
            "This code expires in 10 minutes. If you did not sign up for ScholarHub, ignore this message.",ct,
            ConfirmationEmailTemplate.Render(code));
}
