import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getLimit, PlanType } from "@/lib/plans";
import { saveAiHistory } from "@/lib/db";
import { captureApiError } from "@/lib/monitoring";

export async function POST(req: Request) {
  try {
    // 1. KIỂM TRA ĐĂNG NHẬP VÀ GIỚI HẠN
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

    // 2. LOGIC XỬ LÝ AI
    const { text, mode, language } = await req.json();

    if (!text || text.trim() === "") {
      return NextResponse.json({ error: "Vui lòng nhập nội dung." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Chưa cấu hình GEMINI_API_KEY." }, { status: 500 });
    }

    let systemPrompt = "";
    if (mode === "chat") {
      systemPrompt = "Bạn là một trợ lý học tập thông minh, thân thiện. Hãy trả lời câu hỏi của người dùng một cách ngắn gọn, dễ hiểu và chính xác.";
    } else if (mode === "rewrite") {
      systemPrompt = "Bạn là chuyên gia ngôn ngữ. Hãy viết lại đoạn văn bản sau sao cho mạch lạc, chuyên nghiệp hơn và tránh trùng lặp (paraphrase). CHỈ TRẢ VỀ ĐOẠN VĂN ĐÃ VIẾT LẠI, không giải thích gì thêm.";
    } else if (mode === "translate") {
      systemPrompt = `Bạn là dịch giả chuyên nghiệp. Hãy dịch đoạn văn bản sau sang ${language || "Tiếng Anh"}. CHỈ TRẢ VỀ BẢN DỊCH, không kèm giải thích.`;
    }

    const prompt = `${systemPrompt}\n\nNội dung người dùng:\n"""\n${text}\n"""`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || "Lỗi từ Gemini API");

    const resultText = (data.candidates?.[0]?.content?.parts?.[0]?.text || "Không có phản hồi.").trim();

    if (userId) {
      saveAiHistory({
        userId,
        tool: "Trợ lý AI",
        title:
          mode === "rewrite"
            ? "Viết lại đoạn văn"
            : mode === "translate"
            ? `Dịch (${language || "Tiếng Anh"})`
            : "Hỏi đáp AI",
        inputPreview: text.trim().slice(0, 180),
        output: resultText,
      }).catch((err) => console.error("[History] Failed to save AI result:", err));
    }

    return NextResponse.json({ result: resultText });
  } catch (err: unknown) {
    captureApiError(err, { route: "/api/ai" });
    const message = err instanceof Error ? err.message : "Lỗi server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
