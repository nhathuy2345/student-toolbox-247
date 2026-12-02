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

    const limit = getLimit(userPlan, "aiTools");
    const rateLimitResult = await checkRateLimit("aiTools", limit);
    if (!rateLimitResult.success) return NextResponse.json({ error: rateLimitResult.error }, { status: 429 });

    const { topic, slideCount } = await req.json();

    if (!topic || topic.trim().length < 10) {
      return NextResponse.json({ error: "Vui lòng nhập chủ đề hoặc nội dung chi tiết hơn." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "Chưa cấu hình API Key." }, { status: 500 });

    const prompt = `Bạn là một chuyên gia thiết kế bài giảng và thuyết trình. Hãy tạo dàn ý cho một bài thuyết trình dựa trên chủ đề/nội dung sau:
    """
    ${topic}
    """
    Yêu cầu bắt buộc:
    1. Tạo chính xác ${slideCount} slide.
    2. Trả về ĐÚNG định dạng JSON là một mảng các object, KHÔNG kèm bất kỳ văn bản giải thích nào khác ngoài JSON.
    3. Định dạng mẫu:
    [
      {
        "slideNumber": 1,
        "title": "Tiêu đề của Slide 1",
        "bullets": ["Ý chính 1", "Ý chính 2", "Ý chính 3"]
      }
    ]
    Lưu ý: Nội dung trong "bullets" phải là tiếng Việt, ngắn gọn, dễ đọc trên slide (không viết đoạn văn dài).`;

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

    let resultText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    resultText = resultText.replace(/```json/g, "").replace(/```/g, "").trim();

    try {
      const slideData = JSON.parse(resultText);
      return NextResponse.json({ slides: slideData });
    } catch {
      return NextResponse.json({ error: "AI trả về sai định dạng, vui lòng thử lại." }, { status: 500 });
    }

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lỗi server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}