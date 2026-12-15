// Escape HTML special characters
const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const STATUS_LABELS = {
  pending: "قيد الانتظار",
  confirmed: "تم تأكيد الطلب",
  processing: "جاري التجهيز",
  shipped: "تم الشحن",
  delivered: "تم التوصيل",
  cancelled: "تم الإلغاء",
  returned: "تم الإرجاع",
};

// Build RTL HTML email for admin order status updates
export function buildOrderStatusEmailHtml({
  order,
  customerName = "عميلنا العزيز",
  brandName = "Lamsa",
}) {
  const safeBrand = escapeHtml(brandName);
  const statusLabel = STATUS_LABELS[order.status] || escapeHtml(order.status);
  const totalAmount = Number(order.totalPrice || 0).toFixed(2);

  const noteBlock = order.adminNote
    ? `
      <div style="margin-top:12px; padding:12px 14px; background-color:#f9fafb; border:1px solid #e5e7eb; border-radius:8px; font-size:13px; color:#374151;">
        <strong>ملاحظة:</strong> ${escapeHtml(order.adminNote)}
      </div>
    `
    : "";

  return `
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>تحديث حالة الطلب</title>
    </head>
    <body dir="rtl" style="margin:0; padding:0; background-color:#f4f5f7; font-family:Tahoma, Arial, sans-serif; color:#1f2937; direction:rtl; text-align:right;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" dir="rtl" style="background-color:#f4f5f7; padding:32px 16px; direction:rtl;">
        <tr>
          <td align="center">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" dir="rtl" style="max-width:520px; background-color:#ffffff; border-radius:12px; border:1px solid #e5e7eb; overflow:hidden; direction:rtl; text-align:right;">
              <tr>
                <td dir="rtl" style="padding:22px 26px 16px; border-bottom:1px solid #f0f2f5; text-align:right;">
                  <div style="font-size:18px; font-weight:700; color:#111827;">${safeBrand}</div>
                </td>
              </tr>
              <tr>
                <td dir="rtl" style="padding:26px; text-align:right;">
                  <p style="margin:0 0 10px; font-size:15px; line-height:1.7; color:#374151;">
                    مرحباً <strong>${escapeHtml(customerName)}</strong>،
                  </p>
                  <p style="margin:0 0 16px; font-size:15px; line-height:1.7; color:#374151;">
                    تم تحديث حالة طلبك رقم
                    <strong dir="ltr" style="display:inline-block;">#${escapeHtml(order._id)}</strong>
                    إلى: <strong>${statusLabel}</strong>.
                  </p>
                  <div style="padding:14px 16px; background-color:#f9fafb; border:1px solid #e5e7eb; border-radius:10px; font-size:14px; color:#374151;">
                    <strong>الإجمالي:</strong>
                    <span dir="ltr" style="display:inline-block;">${totalAmount} EGP</span>
                  </div>
                  ${noteBlock}
                  <p style="margin:20px 0 0; font-size:13px; line-height:1.7; color:#4b5563;">
                    شكراً لتسوقك معنا في ${safeBrand}.
                  </p>
                </td>
              </tr>
              <tr>
                <td dir="rtl" style="padding:14px 26px; background-color:#fafafa; border-top:1px solid #f0f2f5; font-size:12px; color:#9ca3af; text-align:right;">
                  هذه رسالة تلقائية من ${safeBrand}، يرجى عدم الرد عليها.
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