import { Redis } from "@upstash/redis";
import { PLANS, PlanType } from "@/lib/plans";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

const EMAIL_LOG_TTL = 60 * 60 * 24 * 90;

interface EmailSendResult {
  sent: boolean;
  skipped?: string;
  id?: string;
  error?: string;
}

async function sendViaResend(payload: {
  to: string;
  subject: string;
  html: string;
  tag: string;
  orderCode: string;
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL || "Student Toolbox 247 <onboarding@resend.dev>";

  if (!apiKey) {
    return { sent: false, skipped: "RESEND_API_KEY not configured" };
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
      }),
    });

    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    const result: EmailSendResult = res.ok
      ? { sent: true, id: data.id }
      : { sent: false, error: data.message || `HTTP ${res.status}` };

    await redis
      .lpush(
        "sepay:email:logs",
        JSON.stringify({
          at: new Date().toISOString(),
          to: payload.to,
          tag: payload.tag,
          orderCode: payload.orderCode,
          ...result,
        })
      )
      .then(() => redis.ltrim("sepay:email:logs", 0, 199))
      .then(() => redis.expire("sepay:email:logs", EMAIL_LOG_TTL))
      .catch(() => {});

    return result;
  } catch (err) {
    return { sent: false, error: err instanceof Error ? err.message : "Email send failed" };
  }
}

export async function sendPaymentReceiptEmail(params: {
  to: string;
  userName?: string;
  orderCode: string;
  planId: PlanType;
  amount: number;
  transactionId: string;
  paidAt: string;
  endDate: string | null;
}): Promise<EmailSendResult> {
  if (!params.to) return { sent: false, skipped: "Missing recipient email" };

  // Deduplicate receipt email per orderCode
  const lock = await redis.set(`sepay:email:sent:${params.orderCode}:paid`, "1", {
    nx: true,
    ex: EMAIL_LOG_TTL,
  });
  if (!lock) return { sent: false, skipped: "Receipt already sent" };

  const planName = PLANS[params.planId]?.name || params.planId.toUpperCase();
  const formattedAmount = `${params.amount.toLocaleString("vi-VN")}đ`;
  const formattedPaidAt = new Date(params.paidAt).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
  });
  const formattedExpiry = params.endDate
    ? new Date(params.endDate).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })
    : "Vĩnh viễn (Không giới hạn)";

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
    <div style="background:#ffffff;border-radius:16px;padding:28px;border:1px solid #e2e8f0;">
      <h2 style="margin:0 0 8px;color:#059669;">Xác nhận thanh toán thành công</h2>
      <p style="margin:0 0 20px;color:#475569;font-size:14px;">
        Xin chào <strong>${params.userName || "bạn"}</strong>, cảm ơn bạn đã nâng cấp gói tại <strong>Student Toolbox 247</strong>.
      </p>
      <table style="width:100%;border-collapse:collapse;font-size:14px;margin-bottom:20px;">
        <tr><td style="padding:8px 0;color:#64748b;border-bottom:1px solid #f1f5f9;">Mã đơn hàng</td><td style="padding:8px 0;font-weight:bold;text-align:right;border-bottom:1px solid #f1f5f9;">${params.orderCode}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;border-bottom:1px solid #f1f5f9;">Gói dịch vụ</td><td style="padding:8px 0;font-weight:bold;text-align:right;border-bottom:1px solid #f1f5f9;">${planName}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;border-bottom:1px solid #f1f5f9;">Số tiền</td><td style="padding:8px 0;font-weight:bold;text-align:right;border-bottom:1px solid #f1f5f9;">${formattedAmount}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;border-bottom:1px solid #f1f5f9;">Mã giao dịch SePay</td><td style="padding:8px 0;font-family:monospace;text-align:right;border-bottom:1px solid #f1f5f9;">${params.transactionId}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;border-bottom:1px solid #f1f5f9;">Thời gian thanh toán</td><td style="padding:8px 0;text-align:right;border-bottom:1px solid #f1f5f9;">${formattedPaidAt}</td></tr>
        <tr><td style="padding:8px 0;color:#64748b;">Ngày hết hạn</td><td style="padding:8px 0;font-weight:bold;text-align:right;">${formattedExpiry}</td></tr>
      </table>
      <p style="margin:0;font-size:12px;color:#64748b;">
        Email này là biên nhận điện tử cho giao dịch của bạn. Nếu cần đối soát hoặc hỗ trợ, vui lòng cung cấp mã đơn <strong>${params.orderCode}</strong>.
      </p>
    </div>
  </div>`;

  return sendViaResend({
    to: params.to,
    subject: `[Student Toolbox 247] Biên nhận thanh toán đơn ${params.orderCode}`,
    html,
    tag: "payment_receipt",
    orderCode: params.orderCode,
  });
}

export async function sendOrderExpiredEmail(params: {
  to: string;
  userName?: string;
  orderCode: string;
  planId: PlanType;
  amount: number;
  expiresAt: string;
}): Promise<EmailSendResult> {
  if (!params.to) return { sent: false, skipped: "Missing recipient email" };

  const lock = await redis.set(`sepay:email:sent:${params.orderCode}:expired`, "1", {
    nx: true,
    ex: EMAIL_LOG_TTL,
  });
  if (!lock) return { sent: false, skipped: "Expired notice already sent" };

  const planName = PLANS[params.planId]?.name || params.planId.toUpperCase();
  const formattedAmount = `${params.amount.toLocaleString("vi-VN")}đ`;
  const formattedExpiry = new Date(params.expiresAt).toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
  });

  const html = `
  <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#f8fafc;color:#0f172a;">
    <div style="background:#ffffff;border-radius:16px;padding:28px;border:1px solid #e2e8f0;">
      <h2 style="margin:0 0 8px;color:#dc2626;">Đơn thanh toán đã hết hạn</h2>
      <p style="margin:0 0 16px;color:#475569;font-size:14px;">
        Xin chào <strong>${params.userName || "bạn"}</strong>, đơn thanh toán <strong>${params.orderCode}</strong> (${planName} - ${formattedAmount}) đã hết hạn lúc ${formattedExpiry} do chưa ghi nhận chuyển khoản trong 30 phút.
      </p>
      <p style="margin:0;font-size:13px;color:#475569;">
        Nếu bạn vẫn muốn nâng cấp, vui lòng tạo mã QR mới tại trang Nâng cấp. Trường hợp bạn đã chuyển khoản nhầm sau thời gian hết hạn, hệ thống đối soát tự động sẽ kiểm tra hoặc bạn có thể liên hệ hỗ trợ kèm mã đơn <strong>${params.orderCode}</strong>.
      </p>
    </div>
  </div>`;

  return sendViaResend({
    to: params.to,
    subject: `[Student Toolbox 247] Đơn thanh toán ${params.orderCode} đã hết hạn`,
    html,
    tag: "order_expired",
    orderCode: params.orderCode,
  });
}
