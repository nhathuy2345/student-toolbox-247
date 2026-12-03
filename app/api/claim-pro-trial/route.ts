import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";

export async function POST() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const metadata = user.publicMetadata || {};

    // Nếu đã từng nhận ưu đãi hoặc đang dùng Pro/Premium thì không cấp lại
    if (metadata.proTrialClaimed || metadata.plan === "pro" || metadata.plan === "premium") {
      return NextResponse.json({
        claimed: false,
        plan: (metadata.plan as string) || "free",
      });
    }

    const now = new Date();
    const expiresAt = now.getTime() + 30 * 24 * 60 * 60 * 1000; // 30 ngày
    const startDate = now.toISOString();
    const endDate = new Date(expiresAt).toISOString();

    await client.users.updateUserMetadata(userId, {
      publicMetadata: {
        ...metadata,
        plan: "pro",
        proTrialClaimed: true,
        proTrialExpiresAt: expiresAt,
        startDate,
        endDate,
      },
    });

    return NextResponse.json({
      claimed: true,
      plan: "pro",
      expiresAt,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lỗi server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
