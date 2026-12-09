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

    const { code, errorLog, language } = await req.json();

    if (!code || code.trim() === "") {
      return NextResponse.json({ error: "Vui lòng dán đoạn code cần kiểm tra." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Chưa cấu hình GEMINI_API_KEY." }, { status: 500 });
    }

    const langLabel = language && language !== "auto" ? language : "tự động nhận diện";

    const prompt = `Bạn là một giảng viên IT và Senior Software Engineer tận tâm. Sinh viên đang gặp lỗi với đoạn code sau.
Ngôn ngữ lập trình: ${langLabel}

Đoạn code:
\`\`\`
${code}
\`\`\`

${errorLog?.trim() ? `Thông báo lỗi từ compiler/console:\n\`\`\`\n${errorLog}\n\`\`\`` : "Không có thông báo lỗi kèm theo, hãy tự phân tích logic và cú pháp."}

Hãy trả về kết quả dưới dạng JSON hợp lệ (KHÔNG bọc trong markdown \`\`\`json) với cấu trúc chính xác như sau:
{
  "detectedLanguage": "Tên ngôn ngữ lập trình",
  "errorLine": "Chỉ rõ dòng hoặc vị trí gây lỗi (ví dụ: 'Dòng 12: thiếu dấu chấm phẩy' hoặc 'Logic vòng lặp for ở dòng 8')",
  "rootCause": "Giải thích nguyên nhân gốc rễ dễ hiểu cho sinh viên (bằng tiếng Việt, có thể dùng markdown ngắn gọn)",
  "fixedCode": "Toàn bộ đoạn code đã được sửa hoàn chỉnh, sạch sẽ (chỉ chứa code, không bọc \`\`\`)",
  "preventionTip": "1 lời khuyên ngắn gọn để lần sau không mắc lại lỗi này"
}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            maxOutputTokens: 4096,
            responseMimeType: "application/json",
          },
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || "Lỗi từ Gemini API");
    }

    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
    let parsed;
    try {
      parsed = JSON.parse(rawText);
    } catch {
      const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
      parsed = JSON.parse(cleaned);
    }

    return NextResponse.json({
      result: parsed,
      remaining: rateLimitResult.remaining,
    });
  } catch (error: unknown) {
    console.error("AI Code Debugger Error:", error);
    const message = error instanceof Error ? error.message : "Đã xảy ra lỗi khi phân tích code.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
