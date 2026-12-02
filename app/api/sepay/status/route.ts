import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { Redis } from "@upstash/redis";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export async function GET(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const orderCode = searchParams.get("orderCode")?.toUpperCase();
    if (!orderCode) {
      return NextResponse.json({ error: "Missing orderCode" }, { status: 400 });
    }

    const rawOrder = await redis.get<string | { userId: string; status: string; planId: string }>(
      `sepay:order:${orderCode}`
    );
    if (!rawOrder) {
      return NextResponse.json({ status: "expired" });
    }

    const order = typeof rawOrder === "string" ? JSON.parse(rawOrder) : rawOrder;
    if (order.userId !== userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    return NextResponse.json({ status: order.status, planId: order.planId });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Status check error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
