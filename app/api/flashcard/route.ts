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

    const { text, count = 10, style = "qa" } = await req.json();

    if (!text || text.trim().length < 20) {
      return NextResponse.json({ error: "Văn bản quá ngắn để tạo flashcard (tối thiểu 20 ký tự)." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "Chưa cấu hình API Key." }, { status: 500 });

    const safeCount = Math.min(Math.max(Number(count) || 10, 3), 25);

    const styleInstructions: Record<string, string> = {
      qa: "Mặt trước (front) là câu hỏi ôn tập súc tích, mặt sau (back) là câu trả lời chính xác, dễ nhớ.",
      vocab: "Mặt trước (front) là từ vựng hoặc thuật ngữ, mặt sau (back) là nghĩa tiếng Việt, phiên âm/loại từ (nếu có) và 1 ví dụ ngắn.",
      concept: "Mặt trước (front) là tên khái niệm/định lý/sự kiện, mặt sau (back) là định nghĩa cốt lõi và ý nghĩa/ứng dụng.",
    };

    const selectedStyleRule = styleInstructions[style] || styleInstructions.qa;

    const prompt = `Bạn là một chuyên gia thiết kế bài giảng. Hãy đọc đoạn văn bản sau và tạo ra danh sách các Flashcard (Thẻ ghi nhớ) để ôn tập.
    Yêu cầu bắt buộc:
    1. Trích xuất các khái niệm, sự kiện, hoặc từ vựng quan trọng nhất.
    2. ${selectedStyleRule}
    3. Trả về ĐÚNG định dạng JSON là một mảng các object, KHÔNG kèm bất kỳ văn bản giải thích nào khác.
    4. Định dạng mẫu:
    [
      { "front": "Mặt trước thẻ", "back": "Mặt sau thẻ" }
    ]
    Lưu ý: Tạo khoảng ${safeCount} thẻ (tối đa ${safeCount} thẻ). Nội dung bằng tiếng Việt (trừ khi văn bản gốc là tiếng Anh hoặc từ vựng ngoại ngữ).
    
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