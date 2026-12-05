import { NextResponse } from "next/server";
import { clerkClient } from "@clerk/nextjs/server";
import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

type OrderData = {
  userId: string;
  planId: "pro" | "premium" | "lifetime";
  amount: number;
  status: "pending" | "paid";
  createdAt: string;
};

export async function POST(req: Request) {
  try {
    const expectedKey = process.env.NEXT_PUBLIC_SEPAY_WEBHOOK_API_KEY;
    if (expectedKey) {
      const authHeader = req.headers.get("authorization") || "";
      if (authHeader !== `Apikey ${expectedKey}`) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
    }

    const body = await req.json();
    const content: string = body.content || body.description || "";
    const transferAmount: number = Number(body.transferAmount || 0);

    const match = content.match(/STBX[A-Z0-9]+/i);
    if (!match) {
      return NextResponse.json({ success: true, message: "No order code found" });
    }

    const orderCode = match[0].toUpperCase();
    const rawOrder = await redis.get<string | OrderData>(`sepay:order:${orderCode}`);
    if (!rawOrder) {
      return NextResponse.json({ success: true, message: "Order not found or expired" });
    }

    const order: OrderData = typeof rawOrder === "string" ? JSON.parse(rawOrder) : rawOrder;
    if (order.status === "paid") {
      return NextResponse.json({ success: true, message: "Already processed" });
    }

    if (transferAmount < order.amount) {
      return NextResponse.json({ success: false, message: "Insufficient amount" }, { status: 400 });
    }

    const now = new Date();
    const endDate = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const client = await clerkClient();
    await client.users.updateUserMetadata(order.userId, {
      publicMetadata: {
        plan: order.planId,
        startDate: now.toISOString(),
        endDate: order.planId === "lifetime" ? null : endDate.toISOString(),
      },
    });

    await redis.set(
      `sepay:order:${orderCode}`,
      JSON.stringify({ ...order, status: "paid", paidAt: now.toISOString() }),
      { ex: 86400 }
    );

    return NextResponse.json({ success: true, orderCode, planId: order.planId });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Webhook error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
