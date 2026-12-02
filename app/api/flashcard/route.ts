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

    const { text } = await req.json();

    if (!text || text.trim().length < 20) {
      return NextResponse.json({ error: "Văn bản quá ngắn để tạo flashcard." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "Chưa cấu hình API Key." }, { status: 500 });

    const prompt = `Bạn là một chuyên gia thiết kế bài giảng. Hãy đọc đoạn văn bản sau và tạo ra danh sách các Flashcard (Thẻ ghi nhớ) để ôn tập.
    Yêu cầu bắt buộc:
    1. Trích xuất các khái niệm, sự kiện, hoặc từ vựng quan trọng nhất.
    2. Trả về ĐÚNG định dạng JSON là một mảng các object, KHÔNG kèm bất kỳ văn bản giải thích nào khác.
    3. Định dạng mẫu:
    [
      { "front": "Câu hỏi hoặc Khái niệm", "back": "Câu trả lời hoặc Định nghĩa chi tiết" }
    ]
    Lưu ý: Tạo tối đa 15 thẻ. Nội dung bằng tiếng Việt (trừ khi văn bản gốc là tiếng Anh).
    
    Đoạn văn bản:
    """
    ${text}
    """`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.3 },
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || "Lỗi gọi AI");

    let resultText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    resultText = resultText.replace(/```json/g, "").replace(/```/g, "").trim();

    try {
      const cards = JSON.parse(resultText);
      return NextResponse.json({ cards });
    } catch {
      return NextResponse.json({ error: "AI trả về sai định dạng, vui lòng thử lại." }, { status: 500 });
    }

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lỗi server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}