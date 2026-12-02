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
      return NextResponse.json({ error: "Văn bản quá ngắn để tạo sơ đồ." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "Chưa cấu hình API Key." }, { status: 500 });

    const prompt = `Bạn là một chuyên gia phân tích dữ liệu. Hãy chuyển đoạn văn bản sau thành cấu trúc Sơ đồ tư duy (Mindmap) dưới định dạng Markdown.
    Yêu cầu bắt buộc:
    1. Sử dụng "#" cho Tiêu đề chính (Gốc).
    2. Sử dụng "##" cho các ý chính (Nhánh cấp 1).
    3. Sử dụng "-" cho các ý phụ (Nhánh cấp 2).
    4. Chỉ trả về mã Markdown, KHÔNG kèm bất kỳ văn bản giải thích nào khác ngoài code.
    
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
    resultText = resultText.replace(/```markdown/g, "").replace(/```/g, "").trim();

    return NextResponse.json({ markdown: resultText });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lỗi server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}