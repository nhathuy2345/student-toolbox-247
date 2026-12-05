import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

const PLAN_PRICES: Record<"pro" | "premium" | "lifetime", number> = {
  pro: 30000,
  premium: 99000,
  lifetime: 199000,
};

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

    const bankCode = process.env.NEXT_PUBLIC_SEPAY_BANK_CODE || "MB";
    const accountNumber = process.env.NEXT_PUBLIC_SEPAY_ACCOUNT_NUMBER;
    const accountName = process.env.NEXT_PUBLIC_SEPAY_ACCOUNT_NAME || "STUDENT TOOLBOX";

    if (!accountNumber) {
      return NextResponse.json(
        { error: "Chưa cấu hình NEXT_PUBLIC_SEPAY_ACCOUNT_NUMBER trong biến môi trường." },
        { status: 500 }
      );
    }

    const amount = PLAN_PRICES[planId];
    const orderCode = `STBX${Date.now().toString().slice(-6)}${Math.floor(10 + Math.random() * 90)}`;

    await redis.set(
      `sepay:order:${orderCode}`,
      JSON.stringify({
        userId,
        planId,
        amount,
        status: "pending",
        createdAt: new Date().toISOString(),
      }),
      { ex: 1800 } // 30 minutes
    );

    const qrUrl = `https://qr.sepay.vn/img?acc=${encodeURIComponent(accountNumber)}&bank=${encodeURIComponent(bankCode)}&amount=${amount}&des=${encodeURIComponent(orderCode)}&template=compact`;

    return NextResponse.json({
      orderCode,
      planId,
      amount,
      bankCode,
      accountNumber,
      accountName,
      qrUrl,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lỗi tạo đơn thanh toán";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
