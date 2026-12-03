import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";

export async function GET() {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
    }

    const client = await clerkClient();
    const { data: users } = await client.users.getUserList({ limit: 50, orderBy: "-created_at" });

    const formatted = users.map((u) => {
      const meta = (u.publicMetadata || {}) as Record<string, unknown>;
      const endDate =
        (meta.endDate as string | undefined) ||
        (meta.proTrialExpiresAt ? new Date(meta.proTrialExpiresAt as number).toISOString() : undefined);

      return {
        id: u.id,
        name: [u.firstName, u.lastName].filter(Boolean).join(" ") || "Người dùng",
        email: u.emailAddresses?.[0]?.emailAddress || "Không có email",
        plan: (meta.plan as string) || "free",
        startDate: (meta.startDate as string | undefined) || new Date(u.createdAt).toISOString(),
        endDate: endDate || null,
      };
    });

    return NextResponse.json({ users: formatted });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lỗi tải danh sách người dùng";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });
    }

    const { targetUserId, action, days, plan } = await req.json();
    if (!targetUserId) {
      return NextResponse.json({ error: "Thiếu targetUserId." }, { status: 400 });
    }

    const client = await clerkClient();
    const targetUser = await client.users.getUser(targetUserId);
    const meta = (targetUser.publicMetadata || {}) as Record<string, unknown>;

    if (action === "cancel") {
      await client.users.updateUserMetadata(targetUserId, {
        publicMetadata: {
          ...meta,
          plan: "free",
          endDate: null,
          proTrialExpiresAt: null,
        },
      });
      return NextResponse.json({ success: true });
    }

    if (action === "extend") {
      const addDays = Math.max(1, Number(days) || 30);
      const currentEndRaw =
        (meta.endDate as string | undefined) ||
        (meta.proTrialExpiresAt ? new Date(meta.proTrialExpiresAt as number).toISOString() : undefined);

      const baseTime =
        currentEndRaw && new Date(currentEndRaw).getTime() > Date.now()
          ? new Date(currentEndRaw).getTime()
          : Date.now();

      const newEndTime = baseTime + addDays * 24 * 60 * 60 * 1000;
      const currentPlan = (meta.plan as string) || "free";
      const nextPlan = plan || (currentPlan === "free" ? "pro" : currentPlan);

      await client.users.updateUserMetadata(targetUserId, {
        publicMetadata: {
          ...meta,
          plan: nextPlan,
          startDate: (meta.startDate as string) || new Date().toISOString(),
          endDate: new Date(newEndTime).toISOString(),
          proTrialExpiresAt: newEndTime,
        },
      });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Hành động không hợp lệ." }, { status: 400 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lỗi cập nhật tài khoản";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
