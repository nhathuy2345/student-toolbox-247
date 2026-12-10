import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { OrderData, PLAN_PRICES, saveOrder, SepayPlanId } from "@/lib/sepay";

const ORDER_PAYMENT_WINDOW_MS = 30 * 60 * 1000; // 30 minutes

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Vui lòng đăng nhập để mua gói." }, { status: 401 });
    }

    const { planId } = (await req.json()) as { planId?: string };
    if (planId !== "pro" && planId !== "premium" && planId !== "lifetime") {
      return NextResponse.json({ error: "Gói dịch vụ không hợp lệ." }, { status: 400 });
    }

    const bankCode = process.env.SEPAY_BANK_CODE || process.env.NEXT_PUBLIC_SEPAY_BANK_CODE || "MB";
    const accountNumber =
      process.env.SEPAY_ACCOUNT_NUMBER || process.env.NEXT_PUBLIC_SEPAY_ACCOUNT_NUMBER;
    const accountName =
      process.env.SEPAY_ACCOUNT_NAME ||
      process.env.NEXT_PUBLIC_SEPAY_ACCOUNT_NAME ||
      "STUDENT TOOLBOX";

    if (!accountNumber) {
      return NextResponse.json(
        { error: "Chưa cấu hình SEPAY_ACCOUNT_NUMBER trong biến môi trường." },
        { status: 500 }
      );
    }

    const typedPlanId: SepayPlanId = planId;
    const amount = PLAN_PRICES[typedPlanId];
    const orderCode = `STBX${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 90)}`;
    const now = new Date();
    const expiresAt = new Date(now.getTime() + ORDER_PAYMENT_WINDOW_MS);

    const order: OrderData = {
      orderCode,
      userId,
      planId: typedPlanId,
      amount,
      status: "pending",
      createdAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      history: [
        {
          from: null,
          to: "pending",
          at: now.toISOString(),
          reason: "Order created",
        },
      ],
    };

    await saveOrder(order);

    const qrUrl = `https://qr.sepay.vn/img?acc=${encodeURIComponent(accountNumber)}&bank=${encodeURIComponent(bankCode)}&amount=${amount}&des=${encodeURIComponent(orderCode)}&template=compact`;

    return NextResponse.json({
      orderCode,
      planId: typedPlanId,
      amount,
      bankCode,
      accountNumber,
      accountName,
      expiresAt: order.expiresAt,
      qrUrl,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lỗi tạo đơn thanh toán";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
