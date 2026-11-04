using System.Net;

namespace ScholarHub.Infrastructure;

/// <summary>Inline styles and presentation tables support desktop and mobile email clients.</summary>
public static class ConfirmationEmailTemplate
{
    public static string Render(string code) => $$"""
        <!doctype html>
        <html lang="en">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <meta name="color-scheme" content="light">
          <title>Confirm your ScholarHub email</title>
        </head>
        <body style="margin:0;padding:0;background-color:#f2f5fb;font-family:Arial,Helvetica,sans-serif;color:#15233b;">
          <div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;">Your ScholarHub verification code is ready. Valid for 10 minutes.</div>
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f2f5fb;">
            <tr><td align="center" style="padding:40px 16px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
                <tr><td style="padding:0 8px 24px;">
                  <table role="presentation" cellpadding="0" cellspacing="0"><tr>
                    <td width="42" height="42" align="center" bgcolor="#2859c5" style="border-radius:12px;color:#ffffff;font-size:15px;font-weight:700;letter-spacing:-1px;">SH</td>
                    <td style="padding-left:12px;font-size:22px;font-weight:700;letter-spacing:-0.5px;color:#15233b;">ScholarHub</td>
                  </tr></table>
                </td></tr>
                <tr><td bgcolor="#ffffff" style="padding:36px 24px;border:1px solid #e0e7f1;border-radius:20px;">
                  <h1 style="margin:0 0 16px;font-size:30px;line-height:38px;letter-spacing:-0.8px;color:#15233b;">One step closer.<br>Confirm your email.</h1>
                  <p style="margin:0 0 28px;font-size:16px;line-height:26px;color:#526078;">Welcome to ScholarHub. Enter this code on the confirmation page to finish setting up your account.</p>
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
                    <td align="center" bgcolor="#edf2fd" style="padding:24px 12px;border:1px solid #dce6fb;border-radius:12px;">
                      <p style="margin:0 0 10px;font-size:12px;line-height:18px;font-weight:700;letter-spacing:1.5px;color:#2859c5;">VERIFICATION CODE</p>
                      <p style="margin:0;font-family:'Courier New',monospace;font-size:36px;line-height:48px;font-weight:700;letter-spacing:6px;color:#15233b;"><span style="-webkit-user-select:all;user-select:all;">{{WebUtility.HtmlEncode(code)}}</span></p>
                    </td>
                  </tr></table>
                  <p style="margin:16px 0 0;text-align:center;font-size:14px;line-height:22px;color:#526078;">Select the six digits above to copy, then paste them on the confirmation page.</p>
                  <p style="margin:8px 0 0;text-align:center;font-size:14px;line-height:22px;color:#526078;">This code expires in <strong style="color:#15233b;">10 minutes.</strong></p>
                  <div style="margin-top:28px;padding-top:24px;border-top:1px solid #e0e7f1;">
                    <p style="margin:0;font-size:13px;line-height:22px;color:#526078;">Keep this code private. If you didn’t sign up for ScholarHub, you can ignore this email.</p>
                  </div>
                </td></tr>
                <tr><td align="center" style="padding:24px 16px 0;">
                  <p style="margin:0 0 6px;font-size:13px;font-weight:700;line-height:20px;color:#526078;">ScholarHub</p>
                  <p style="margin:0;font-size:12px;line-height:20px;color:#526078;">Scholarship discovery, organized.</p>
                </td></tr>
              </table>
            </td></tr>
          </table>
        </body>
        </html>
        """;
}
