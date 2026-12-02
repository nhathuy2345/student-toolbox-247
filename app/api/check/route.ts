import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getLimit, PlanType } from "@/lib/plans";

const BACKEND_URL = "https://plagiarism-checker-8gvn.onrender.com";

export async function POST(req: Request) {
  try {
    // 1. KIỂM TRA ĐĂNG NHẬP VÀ GIỚI HẠN
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Vui lòng đăng nhập để sử dụng." }, { status: 401 });

    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const userPlan = (user.publicMetadata?.plan as PlanType) || "free";

    const limit = getLimit(userPlan, "plagiarism"); // Dùng giới hạn đạo văn
    const rateLimitResult = await checkRateLimit("plagiarism", limit);
    if (!rateLimitResult.success) {
      return NextResponse.json({ error: rateLimitResult.error }, { status: 429 });
    }

    // 2. LOGIC CŨ
    const body = await req.json();

    if (!body?.text || body.text.trim().length < 30) {
      return NextResponse.json({ error: "Vui lòng nhập ít nhất 30 ký tự." }, { status: 400 });
    }

    const upstream = await fetch(`${BACKEND_URL}/check`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(60_000),
    });

    const data = await upstream.json().catch(() => ({}));

    if (!upstream.ok) {
      return NextResponse.json({ error: data?.error || `Backend trả lỗi ${upstream.status}` }, { status: upstream.status });
    }

    return NextResponse.json(data);
  } catch (err: unknown) {
    if (err instanceof Error && (err.name === "TimeoutError" || err.name === "AbortError")) {
      return NextResponse.json({ error: "Server đang khởi động lại (Render). Vui lòng thử lại sau ~30s." }, { status: 504 });
    }
    const message = err instanceof Error ? err.message : "Không kết nối được tới server plagiarism.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}