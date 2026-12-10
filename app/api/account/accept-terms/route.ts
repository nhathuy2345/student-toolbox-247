import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";

const CURRENT_TERMS_VERSION = "2026-12";

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json().catch(() => ({}))) as {
      accepted?: boolean;
      termsVersion?: string;
    };

    if (!body.accepted) {
      return NextResponse.json(
        { error: "Bạn cần đồng ý với Điều khoản sử dụng và Chính sách bảo mật." },
        { status: 400 }
      );
    }

    const version = body.termsVersion || CURRENT_TERMS_VERSION;
    const acceptedAt = new Date().toISOString();

    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    await client.users.updateUserMetadata(userId, {
      publicMetadata: {
        ...user.publicMetadata,
        termsVersion: version,
        termsAcceptedAt: acceptedAt,
      },
    });

    return NextResponse.json({
      success: true,
      termsVersion: version,
      acceptedAt,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to save terms consent";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
