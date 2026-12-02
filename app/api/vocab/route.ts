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
      return NextResponse.json({ error: "Văn bản quá ngắn để phân tích." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "Chưa cấu hình API Key." }, { status: 500 });

    const prompt = `Bạn là một chuyên gia từ điển học tiếng Anh. Hãy đọc đoạn văn bản sau và trích xuất ra danh sách các từ vựng tiếng Anh cốt lõi.
    Yêu cầu trả về ĐÚNG định dạng JSON là một mảng các object, KHÔNG kèm bất kỳ văn bản nào khác ngoài JSON.
    Định dạng mẫu:
    [
      {
        "word": "Từ tiếng Anh",
        "ipa": "/phiên âm IPA/",
        "type": "Loại từ (n, v, adj, adv...)",
        "cefr": "Trình độ (A1, A2, B1, B2, C1, C2)",
        "meaning": "Nghĩa tiếng Việt ngắn gọn",
        "example": "Một câu ví dụ tiếng Anh có chứa từ này."
      }
    ]
    Lưu ý: Chỉ trích xuất tối đa 15 từ vựng quan trọng nhất. Sắp xếp theo độ khó tăng dần.
    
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
      const vocabData = JSON.parse(resultText);
      return NextResponse.json({ vocab: vocabData });
    } catch {
      return NextResponse.json({ error: "AI trả về sai định dạng, vui lòng thử lại." }, { status: 500 });
    }

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lỗi server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}