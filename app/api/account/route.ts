import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { Redis } from "@upstash/redis";
import { getLimit, PLANS, PlanType } from "@/lib/plans";
import { getAiHistory, getStorageBackend, getUserOrders } from "@/lib/db";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
    }

    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const rawPlan = user.publicMetadata?.plan as PlanType | undefined;
    const plan: PlanType = rawPlan && PLANS[rawPlan] ? rawPlan : "free";
    const startDate = (user.publicMetadata?.startDate as string | null) ?? null;
    const endDate = (user.publicMetadata?.endDate as string | null) ?? null;
    const termsVersion = (user.publicMetadata?.termsVersion as string | null) ?? null;
    const termsAcceptedAt = (user.publicMetadata?.termsAcceptedAt as string | null) ?? null;

    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
    const [aiUsedRaw, plagUsedRaw, orders, history] = await Promise.all([
      redis.get<number>(`limit:${userId}:aiTools:${today}`),
      redis.get<number>(`limit:${userId}:plagiarism:${today}`),
      getUserOrders(userId),
      getAiHistory(userId, 50),
    ]);

    const aiLimit = getLimit(plan, "aiTools");
    const plagLimit = getLimit(plan, "plagiarism");
    const aiUsed = Number(aiUsedRaw || 0);
    const plagUsed = Number(plagUsedRaw || 0);

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.emailAddresses[0]?.emailAddress || "",
        name: `${user.firstName || ""} ${user.lastName || ""}`.trim() || "Thành viên",
      },
      plan,
      planName: PLANS[plan].name,
      startDate,
      endDate,
      termsVersion,
      termsAcceptedAt,
      quota: {
        aiTools: { used: aiUsed, limit: aiLimit, remaining: Math.max(0, aiLimit - aiUsed) },
        plagiarism: { used: plagUsed, limit: plagLimit, remaining: Math.max(0, plagLimit - plagUsed) },
      },
      orders,
      history,
      storageBackend: getStorageBackend(),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Account load error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
