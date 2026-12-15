// Escape HTML special characters
const escapeHtml = (value = "") =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const formatAmount = (amount) => Number(amount || 0).toFixed(2);

// Shared RTL card layout for order emails
const wrapOrderEmail = ({ title, bodyHtml, brandName = "Lamsa" }) => {
  const safeBrand = escapeHtml(brandName);

  return `
    <!DOCTYPE html>
    <html lang="ar" dir="rtl">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>${escapeHtml(title)}</title>
    </head>
    <body dir="rtl" style="margin:0; padding:0; background-color:#f4f5f7; font-family:Tahoma, Arial, sans-serif; color:#1f2937; direction:rtl; text-align:right;">
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" dir="rtl" style="background-color:#f4f5f7; padding:32px 16px; direction:rtl;">
        <tr>
          <td align="center">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" dir="rtl" style="max-width:560px; background-color:#ffffff; border-radius:12px; border:1px solid #e5e7eb; overflow:hidden; direction:rtl; text-align:right;">
              <tr>
                <td dir="rtl" style="padding:22px 26px 16px; border-bottom:1px solid #f0f2f5; text-align:right;">
                  <div style="font-size:18px; font-weight:700; color:#111827;">${safeBrand}</div>
                </td>
              </tr>
              <tr>
                <td dir="rtl" style="padding:26px; text-align:right;">
                  ${bodyHtml}
                  <p style="margin:20px 0 0; font-size:13px; line-height:1.7; color:#4b5563; text-align:right;">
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
};

export function buildOrderConfirmationHtml({
  order,
  customerName = "عميلنا العزيز",
  brandName = "Lamsa",
}) {
  const address = order.shippingAddress || {};
  const itemRows = (order.items || [])
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 0; border-bottom:1px solid #f3f4f6; font-size:14px; color:#111827;">
          ${escapeHtml(item.name)} × ${Number(item.quantity || 0)}
        </td>
        <td dir="ltr" style="padding:8px 0; border-bottom:1px solid #f3f4f6; font-size:14px; color:#374151; text-align:left; white-space:nowrap;">
          ${formatAmount(item.price * item.quantity)} EGP
        </td>
      </tr>
    `
    )
    .join("");

  const discountRow =
    Number(order.discount) > 0
      ? `
      <tr>
        <td style="padding:4px 0; font-size:13px; color:#059669;">الخصم:</td>
        <td dir="ltr" style="padding:4px 0; font-size:13px; color:#059669; text-align:left;">-${formatAmount(order.discount)} EGP</td>
      </tr>
    `
      : "";

  const bodyHtml = `
    <p style="margin:0 0 10px; font-size:15px; line-height:1.7; color:#374151;">
      مرحباً <strong>${escapeHtml(customerName)}</strong>،
    </p>
    <p style="margin:0 0 18px; font-size:15px; line-height:1.7; color:#374151;">
      تم استلام طلبك بنجاح وجارٍ مراجعته. رقم الطلب:
      <strong dir="ltr" style="display:inline-block;">#${escapeHtml(order._id)}</strong>
    </p>

    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 18px; background-color:#f9fafb; border:1px solid #e5e7eb; border-radius:10px; padding:14px 16px;">
      <tr>
        <td colspan="2" style="padding:0 0 8px; font-size:14px; font-weight:700; color:#111827;">ملخص الطلب</td>
      </tr>
      ${itemRows}
      <tr>
        <td style="padding:10px 0 4px; font-size:13px; color:#6b7280;">المجموع الفرعي:</td>
        <td dir="ltr" style="padding:10px 0 4px; font-size:13px; color:#374151; text-align:left;">${formatAmount(order.subtotal)} EGP</td>
      </tr>
      <tr>
        <td style="padding:4px 0; font-size:13px; color:#6b7280;">الشحن:</td>
        <td dir="ltr" style="padding:4px 0; font-size:13px; color:#374151; text-align:left;">${formatAmount(order.shippingFee)} EGP</td>
      </tr>
      <tr>
        <td style="padding:4px 0; font-size:13px; color:#6b7280;">الضريبة (14%):</td>
        <td dir="ltr" style="padding:4px 0; font-size:13px; color:#374151; text-align:left;">${formatAmount(order.tax)} EGP</td>
      </tr>
      ${discountRow}
      <tr>
        <td style="padding:8px 0 0; border-top:1px solid #e5e7eb; font-size:15px; font-weight:700; color:#111827;">الإجمالي النهائي:</td>
        <td dir="ltr" style="padding:8px 0 0; border-top:1px solid #e5e7eb; font-size:15px; font-weight:700; color:#111827; text-align:left;">${formatAmount(order.totalPrice)} EGP</td>
      </tr>
    </table>

    <p style="margin:0; font-size:13px; line-height:1.7; color:#4b5563;">
      <strong>طريقة الدفع:</strong> ${escapeHtml(order.paymentMethod)}<br />
      <strong>عنوان الشحن:</strong> ${escapeHtml(address.fullName)} — ${escapeHtml(address.address)}, ${escapeHtml(address.city)}, ${escapeHtml(address.country)}
    </p>
  `;

  return wrapOrderEmail({
    title: "تأكيد استلام الطلب",
    bodyHtml,
    brandName,
  });
}

export function buildOrderCancelledHtml({
  order,
  customerName = "عميلنا العزيز",
  brandName = "Lamsa",
}) {
  const bodyHtml = `
    <p style="margin:0 0 10px; font-size:15px; line-height:1.7; color:#374151;">
      مرحباً <strong>${escapeHtml(customerName)}</strong>،
    </p>
    <p style="margin:0 0 16px; font-size:15px; line-height:1.7; color:#374151;">
      تم إلغاء طلبك رقم
      <strong dir="ltr" style="display:inline-block;">#${escapeHtml(order._id)}</strong>
      بناءً على طلبك بنجاح.
    </p>
    <div style="padding:14px 16px; background-color:#f9fafb; border:1px solid #e5e7eb; border-radius:10px; font-size:14px; color:#374151;">
      <strong>قيمة الطلب الملغى:</strong>
      <span dir="ltr" style="display:inline-block;">${formatAmount(order.totalPrice)} EGP</span>
    </div>
  `;

  return wrapOrderEmail({
    title: "تأكيد إلغاء الطلب",
    bodyHtml,
    brandName,
  });
}