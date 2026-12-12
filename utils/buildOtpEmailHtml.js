export function buildOtpEmailHtml({ otpCode, expiresInMinutes = 10, brandName = "Lamsa" }) {
  return `
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>رمز التحقق</title>
    </head>
    <body dir="rtl" style="margin:0; padding:0; background-color:#f4f5f7; font-family:Tahoma, Arial, sans-serif; color:#1f2937; direction:rtl; text-align:right;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" dir="rtl" style="background-color:#f4f5f7; padding:32px 16px; direction:rtl;">
        <tr>
          <td align="center">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" dir="rtl" style="max-width:520px; background-color:#ffffff; border-radius:12px; border:1px solid #e5e7eb; overflow:hidden; direction:rtl; text-align:right;">
    
              <!-- Header -->
              <tr>
                <td dir="rtl" style="padding:22px 26px 16px; border-bottom:1px solid #f0f2f5; text-align:right;">
                  <div style="font-size:18px; font-weight:700; color:#111827;">
                    ${brandName}
                  </div>
                </td>
              </tr>
    
              <!-- Body -->
              <tr>
                <td dir="rtl" style="padding:26px; text-align:right;">
                  <p style="margin:0 0 12px; font-size:15px; line-height:1.7; color:#374151; text-align:right;">
                    مرحباً،
                  </p>
                  <p style="margin:0 0 22px; font-size:15px; line-height:1.7; color:#374151; text-align:right;">
                    استخدم رمز التحقق التالي لإتمام العملية. الرمز صالح لمدة <strong>${expiresInMinutes} دقائق</strong> فقط.
                  </p>
    
                  <!-- OTP Box -->
                  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 12px; background-color:#f9fafb; border:1px solid #d1d5db; border-radius:10px;">
                    <tr>
                      <td align="center" style="padding:18px 16px; text-align:center;">
                        <span dir="ltr" style="display:inline-block; font-family:'Courier New', Courier, monospace; font-size:28px; font-weight:700; letter-spacing:6px; color:#111827; user-select:all; -webkit-user-select:all;">
                          ${otpCode}
                        </span>
                      </td>
                    </tr>
                  </table>
    
                  <p style="margin:0 0 20px; font-size:12px; line-height:1.6; color:#6b7280; text-align:right;">
                    اضغط على الرمز لتحديده ونسخه يدوياً، وإذا لم تطلب هذا الرمز فتجاهل الرسالة.
                  </p>
    
                  <p style="margin:0; font-size:13px; line-height:1.7; color:#4b5563; text-align:right;">
                    شكراً لاستخدامك ${brandName}.
                  </p>
                </td>
              </tr>
    
              <!-- Footer -->
              <tr>
                <td dir="rtl" style="padding:14px 26px; background-color:#fafafa; border-top:1px solid #f0f2f5; font-size:12px; color:#9ca3af; text-align:right;">
                  هذه رسالة تلقائية من ${brandName}، يرجى عدم الرد عليها.
                </td>
              </tr>
    
            </table>
          </td>
        </tr>
      </table>
    </body>
    </html>
  `.trim();
}