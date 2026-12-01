using System.Net;
using System.Globalization;

namespace ScholarHub.Infrastructure;

public sealed record ActivityEmail(string Subject, string Text, string Html);
public static class ActivityEmailTemplate
{
    private static string E(string value) => WebUtility.HtmlEncode(value);
    public static int DaysUntil(DateTimeOffset deadline, DateTimeOffset now) =>
        (TimeZoneInfo.ConvertTimeBySystemTimeZoneId(deadline,"Asia/Manila").Date - TimeZoneInfo.ConvertTimeBySystemTimeZoneId(now,"Asia/Manila").Date).Days;
    public static ActivityEmail Deadline(string name, DateTimeOffset deadline, DateTimeOffset now, string? note, string appUrl, string settingsUrl)
    {
        var days = DaysUntil(deadline,now);
        var timing = days <= 0 ? "today" : days == 1 ? "1 day" : $"{days} days";
        var date = TimeZoneInfo.ConvertTimeBySystemTimeZoneId(deadline,"Asia/Manila").ToString("MMMM d, yyyy · h:mm tt",CultureInfo.InvariantCulture)+" PHT";
        var provisional = note?.Contains("Provisional",StringComparison.OrdinalIgnoreCase) == true || note?.Contains("document-preparation cutoff",StringComparison.OrdinalIgnoreCase) == true;
        var heading = provisional ? "Your preparation deadline is approaching" : "Your scholarship deadline is approaching";
        var label = provisional ? "Preparation deadline" : "Applications end";
        var countdown = days <= 0 ? "Today" : $"In {timing}";
        var details = $"<p style=\"margin:0 0 6px;font-size:12px;color:#607086;\">{label}</p><p style=\"margin:0;font-size:28px;font-weight:600;color:#15233b;\">{countdown}</p><p style=\"margin:10px 0 0;font-size:13px;color:#526078;\">{E(date)}</p>";
        var caution = provisional ? "This is a planning date, not a confirmed provider application deadline. Confirm the official closing date with the scholarship office." : "Confirm the current application window and requirements with the official provider.";
        var text = $"{heading}\n\n{name}\n{label}: {countdown}\n{date}\n\n{caution}\nOpen scholarship: {appUrl}\nNotification preferences: {settingsUrl}";
        return new($"ScholarHub reminder: {name}",text,Render(heading,name,details,caution,"View scholarship",appUrl,settingsUrl));
    }
    public static ActivityEmail Inquiry(string name, string subject, string appUrl, string settingsUrl)
    {
        var text = $"The scholarship office replied to your inquiry.\n\n{name}\n{subject}\n\nRead the response and reply in ScholarHub: {appUrl}\nNotification preferences: {settingsUrl}";
        var details = $"<p style=\"margin:0;font-size:13px;line-height:22px;color:#526078;\">Inquiry</p><p style=\"margin:6px 0 0;font-size:16px;line-height:24px;color:#15233b;\">{E(subject)}</p>";
        return new("ScholarHub: the scholarship office replied",text,Render("You have a new response",name,details,"The scholarship office has responded to your inquiry. Open the conversation to read it and send a reply.","Read and reply",appUrl,settingsUrl));
    }
    private static string Render(string title,string name,string details,string body,string cta,string url,string settings) => $$"""
        <!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light dark"><title>{{E(title)}}</title>
        <style>@media(prefers-color-scheme:dark){.email-bg{background:#101214!important}.email-card{background:#181b20!important;border-color:#323842!important}.email-card h1,.email-card h2,.email-card p{color:#e6eaf0!important}.email-brand{color:#e6eaf0!important}.email-detail{background:#222831!important} }</style></head>
        <body class="email-bg" style="margin:0;background:#f6f8fb;font-family:Arial,Helvetica,sans-serif;color:#15233b">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0"><tr><td align="center" style="padding:40px 16px">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px"><tr><td class="email-brand" style="padding:0 4px 24px;font-size:20px;font-weight:700;color:#2959c5">ScholarHub</td></tr>
        <tr><td class="email-card" style="background:#fff;border:1px solid #e3e8f0;border-radius:12px;padding:32px 24px">
        <h1 style="margin:0 0 24px;font-size:24px;line-height:32px;font-weight:600;color:#15233b">{{E(title)}}</h1>
        <h2 style="margin:0 0 20px;font-size:17px;line-height:26px;font-weight:600;color:#15233b">{{E(name)}}</h2>
        <div class="email-detail" style="background:#f5f7fb;border-radius:8px;padding:20px">{{details}}</div>
        <p style="margin:24px 0;font-size:14px;line-height:24px;color:#526078">{{E(body)}}</p>
        <a href="{{E(url)}}" style="display:inline-block;background:#2959c5;border-radius:6px;padding:13px 20px;color:#fff;text-decoration:none;font-size:14px;font-weight:600">{{E(cta)}}</a>
        <p style="margin:24px 0 0;font-size:12px;line-height:20px;color:#607086">If the button does not work, open:<br><a href="{{E(url)}}" style="color:#2959c5;word-break:break-all">{{E(url)}}</a></p>
        </td></tr><tr><td align="center" style="padding:24px 12px;font-size:12px;line-height:20px;color:#607086">Sent for your ScholarHub activity.<br><a href="{{E(settings)}}" style="color:#607086">Manage email notifications</a></td></tr></table>
        </td></tr></table></body></html>
        """;
    public static string AppLink(string? publicUrl, string path)
    {
        if (!Uri.TryCreate(publicUrl,UriKind.Absolute,out var origin) || origin.Scheme != "https" && !(origin.Scheme == "http" && origin.IsLoopback))
            throw new InvalidOperationException("A valid Site:PublicUrl is required for email links.");
        return origin.GetLeftPart(UriPartial.Authority)+path;
    }
}
