import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server"; // 1. Import thêm clerkClient
import { checkRateLimit } from "@/lib/rate-limit";
import { getLimit, PlanType } from "@/lib/plans";

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) return NextResponse.json({ error: "Vui lòng đăng nhập." }, { status: 401 });

    // 2. LẤY THÔNG TIN USER MỚI NHẤT TỪ CLERK DATABASE (Thay vì sessionClaims)
    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    
    // Đọc plan từ publicMetadata
    const userPlan = (user.publicMetadata?.plan as PlanType) || "free";
    
    const limit = getLimit(userPlan, "aiTools");
    const rateLimitResult = await checkRateLimit("aiTools", limit);
    if (!rateLimitResult.success) return NextResponse.json({ error: rateLimitResult.error }, { status: 429 });

    // ... (Phần còn lại của code giữ nguyên)
    const { text, numQuestions } = await req.json();
    if (!text || text.trim().length < 50) {
      return NextResponse.json({ error: "Văn bản quá ngắn (cần ít nhất 50 ký tự)." }, { status: 400 });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "Chưa cấu hình GEMINI_API_KEY." }, { status: 500 });

    const prompt = `Bạn là một giáo viên chuyên nghiệp. Từ đoạn văn bản sau, hãy tạo chính xác ${numQuestions} câu hỏi trắc nghiệm (mỗi câu 4 đáp án A, B, C, D).
    Yêu cầu bắt buộc: Trả về ĐÚNG định dạng JSON là một mảng các object, KHÔNG kèm bất kỳ văn bản nào khác ngoài JSON.
    Định dạng mẫu:
    [
      {
        "question": "Nội dung câu hỏi?",
        "options": ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"],
        "correctIndex": 0, 
        "explanation": "Giải thích ngắn gọn tại sao đáp án này đúng."
      }
    ]
    Lưu ý: "correctIndex" là vị trí của đáp án đúng trong mảng "options" (từ 0 đến 3).
    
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
          generationConfig: { temperature: 0.4 },
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || "Lỗi gọi AI");

    let resultText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    resultText = resultText.replace(/```json/g, "").replace(/```/g, "").trim();

    try {
      const quizData = JSON.parse(resultText);
      return NextResponse.json({ quiz: quizData });
    } catch {
      return NextResponse.json({ error: "AI trả về sai định dạng, vui lòng thử lại." }, { status: 500 });
    }

  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lỗi server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}