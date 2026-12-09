import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getLimit, PlanType } from "@/lib/plans";

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    let userPlan: PlanType = "free";
    if (userId) {
      const client = await clerkClient();
      const user = await client.users.getUser(userId);
      userPlan = (user.publicMetadata?.plan as PlanType) || "free";
    }

    const limit = getLimit(userPlan, "aiTools");
    const rateLimitResult = await checkRateLimit("aiTools", limit);
    if (!rateLimitResult.success) {
      return NextResponse.json({ error: rateLimitResult.error }, { status: 429 });
    }

    const { imageBase64, mimeType, extraPrompt } = await req.json();

    if (!imageBase64 || !mimeType) {
      return NextResponse.json(
        { error: "Vui lòng tải lên ảnh chụp bảng hoặc slide." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Chưa cấu hình GEMINI_API_KEY." }, { status: 500 });
    }

    const prompt = `Bạn là trợ lý học tập thông minh. Sinh viên vừa chụp ảnh bảng viết tay trên lớp hoặc slide bài giảng.
Hãy thực hiện 2 nhiệm vụ:
1. Bóc tách toàn bộ chữ, tiêu đề, gạch đầu dòng, công thức toán/lý/hóa/code trong ảnh và định dạng lại thành Markdown sạch đẹp, có cấu trúc rõ ràng.
2. Giải thích ngắn gọn, dễ hiểu các công thức hoặc khái niệm khó hiểu xuất hiện trong ảnh (nếu có).
${extraPrompt?.trim() ? `\nYêu cầu thêm từ sinh viên: ${extraPrompt}` : ""}

Trả về kết quả bằng tiếng Việt dưới dạng Markdown rõ ràng.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                { text: prompt },
                {
                  inlineData: {
                    mimeType,
                    data: imageBase64,
                  },
                },
              ],
            },
          ],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 4096,
          },
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || "Lỗi từ Gemini Vision API");
    }

    const markdown = data.candidates?.[0]?.content?.parts?.[0]?.text || "Không thể nhận diện nội dung ảnh.";

    return NextResponse.json({
      markdown,
      remaining: rateLimitResult.remaining,
    });
  } catch (error: unknown) {
    console.error("OCR Lecture Notes Error:", error);
    const message = error instanceof Error ? error.message : "Đã xảy ra lỗi khi xử lý ảnh.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
