import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getLimit, PlanType } from "@/lib/plans";

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });

    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const userPlan = (user.publicMetadata?.plan as PlanType) || "free";

    const { type, jobTitle, rawInput, context } = await req.json();

    if (!jobTitle || jobTitle.trim().length < 2) {
      return NextResponse.json({ error: "Vui lòng nhập vị trí ứng tuyển trước khi dùng AI." }, { status: 400 });
    }

    if (type !== "summary" && type !== "experience" && type !== "project") {
      return NextResponse.json({ error: "Loại yêu cầu không hợp lệ." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "Chưa cấu hình API Key." }, { status: 500 });

    const limit = getLimit(userPlan, "aiTools");
    const rateLimitResult = await checkRateLimit("aiTools", limit);
    if (!rateLimitResult.success) return NextResponse.json({ error: rateLimitResult.error }, { status: 429 });

    let prompt = "";
    if (type === "summary") {
      prompt = `Bạn là chuyên gia tuyển dụng HR am hiểu hệ thống lọc CV ATS. Hãy viết một đoạn Mục tiêu nghề nghiệp (Career Summary) chuyên nghiệp, súc tích (3-4 câu, khoảng 60-80 từ) bằng tiếng Việt cho vị trí: "${jobTitle}".
Thông tin nền tảng của ứng viên: "${rawInput || "Sinh viên/ứng viên năng động, có kỹ năng chuyên môn phù hợp"}".
Yêu cầu: Chứa từ khóa ngành nghề chuẩn ATS, nêu bật giá trị mang lại cho doanh nghiệp, không dùng từ sáo rỗng, chỉ trả về đoạn văn bản kết quả.`;
    } else if (type === "experience" || type === "project") {
      prompt = `Bạn là chuyên gia viết CV chuẩn ATS. Hãy viết lại mô tả ${type === "experience" ? "kinh nghiệm làm việc" : "dự án"} cho vị trí "${jobTitle}" (tên công ty/dự án: "${context || ""}") dựa trên ý thô sau:
"""
${rawInput}
"""
Yêu cầu:
- Trình bày 2-3 gạch đầu dòng ngắn gọn (bắt đầu bằng ký tự •).
- Áp dụng công thức STAR / XYZ (Hành động mạnh + Công cụ/Kỹ năng + Kết quả định lượng nếu có).
- Tối ưu từ khóa chuẩn ATS bằng tiếng Việt tự nhiên, chuyên nghiệp.
- Chỉ trả về các gạch đầu dòng kết quả, không giải thích thêm.`;
    } else {
      return NextResponse.json({ error: "Loại yêu cầu không hợp lệ." }, { status: 400 });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.4 },
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || "Lỗi gọi AI");

    const resultText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || "";
    return NextResponse.json({
      result: resultText,
      remaining: rateLimitResult.remaining,
      limit,
    });

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lỗi server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}