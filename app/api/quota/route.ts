import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { Redis } from "@upstash/redis";
import { getLimit, PLANS, PlanType } from "@/lib/plans";

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

function getClientIp(hdrs: Headers): string {
  const rawIp =
    hdrs.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() ||
    hdrs.get("cf-connecting-ip")?.trim() ||
    hdrs.get("x-real-ip")?.trim() ||
    hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "anonymous";
  return rawIp.replace(/^::ffff:/i, "");
}

export async function GET() {
  try {
    const { userId } = await auth();
    let plan: PlanType = "free";
    let endDate: string | null = null;

    if (userId) {
      const client = await clerkClient();
      const user = await client.users.getUser(userId);
      const rawPlan = user.publicMetadata?.plan as PlanType | undefined;
      if (rawPlan && PLANS[rawPlan]) {
        plan = rawPlan;
      }
      endDate = (user.publicMetadata?.endDate as string | null) ?? null;
    }

    const hdrs = await headers();
    const identifier = userId || `ip:${getClientIp(hdrs)}`;
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });

    const [aiUsedRaw, plagUsedRaw] = await Promise.all([
      redis.get<number>(`limit:${identifier}:aiTools:${today}`),
      redis.get<number>(`limit:${identifier}:plagiarism:${today}`),
    ]);

    const aiLimit = getLimit(plan, "aiTools");
    const plagLimit = getLimit(plan, "plagiarism");
    const aiUsed = Number(aiUsedRaw || 0);
    const plagUsed = Number(plagUsedRaw || 0);

    return NextResponse.json({
      authenticated: Boolean(userId),
      plan,
      planName: PLANS[plan].name,
      endDate,
      aiTools: {
        used: aiUsed,
        limit: aiLimit,
        remaining: Math.max(0, aiLimit - aiUsed),
      },
      plagiarism: {
        used: plagUsed,
        limit: plagLimit,
        remaining: Math.max(0, plagLimit - plagUsed),
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Quota check error";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
