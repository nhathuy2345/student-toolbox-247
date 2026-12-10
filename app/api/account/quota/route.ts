import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { getLimit, PLANS, type PlanType } from "@/lib/plans";
import { readDailyQuota } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET() {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ signedIn: false });
  }

  const client = await clerkClient();
  const user = await client.users.getUser(userId);
  const plan = ((user.publicMetadata?.plan as PlanType) || "free");
  const safePlan: PlanType = plan in PLANS ? plan : "free";

  const [aiTools, plagiarism] = await Promise.all([
    readDailyQuota(userId, "aiTools", getLimit(safePlan, "aiTools")),
    readDailyQuota(userId, "plagiarism", getLimit(safePlan, "plagiarism")),
  ]);

  return NextResponse.json({
    signedIn: true,
    plan: safePlan,
    quota: { aiTools, plagiarism },
  });
}
