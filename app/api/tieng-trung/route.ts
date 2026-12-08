import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getLimit, PlanType } from "@/lib/plans";

export async function POST(req: Request) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Vui lòng đăng nhập để dùng tính năng AI." }, { status: 401 });
    }

    const client = await clerkClient();
    const user = await client.users.getUser(userId);
    const userPlan = (user.publicMetadata?.plan as PlanType) || "free";

    const limit = getLimit(userPlan, "aiTools");
    const rateLimitResult = await checkRateLimit("aiTools", limit);
    if (!rateLimitResult.success) {
      return NextResponse.json({ error: rateLimitResult.error }, { status: 429 });
    }

    const body = await req.json();
    const { action } = body;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Chưa cấu hình GEMINI_API_KEY." }, { status: 500 });
    }

    let prompt = "";
    let temperature = 0.3;

    if (action === "lookup") {
      const query = String(body.query || "").trim();
      if (!query) {
        return NextResponse.json({ error: "Vui lòng nhập từ cần tra." }, { status: 400 });
      }

      prompt = `Bạn là từ điển tiếng Trung chuyên sâu (hỗ trợ mọi cấp độ từ HSK 1 đến HSK 9 và ngoài HSK).
Hãy tra cứu và phân tích từ/cụm từ sau: "${query}" (có thể là chữ Hán, Pinyin hoặc nghĩa tiếng Việt).
Yêu cầu trả về ĐÚNG 1 JSON object hợp lệ, KHÔNG kèm markdown hay văn bản nào khác.
Định dạng bắt buộc:
{
  "hanzi": "Chữ Hán giản thể chuẩn",
  "pinyin": "Pinyin có dấu thanh điệu",
  "pinyinPlain": "pinyin không dấu cách nhau bằng khoảng trắng",
  "meaning": "Nghĩa tiếng Việt chính xác, súc tích",
  "hsk": 4,
  "example": "Một câu ví dụ tiếng Trung tự nhiên có chứa từ này.",
  "examplePinyin": "Pinyin của câu ví dụ",
  "exampleMeaning": "Nghĩa tiếng Việt của câu ví dụ",
  "breakdown": [
    {
      "char": "Từng chữ Hán trong từ",
      "radical": "Bộ thủ chính",
      "radicalMeaning": "Tên/nghĩa bộ thủ bằng tiếng Việt",
      "strokes": 8,
      "components": "Cấu tạo chiết tự (ví dụ: 亻 + 尔)"
    }
  ]
}
Lưu ý: "hsk" là số nguyên từ 1 đến 9 (nếu từ nâng cao ngoài HSK 6 thì ghi 7, 8 hoặc 9).`;
    } else if (action === "exam") {
      const hskLevel = String(body.hskLevel || "4");
      const numQuestions = Math.min(Math.max(Number(body.numQuestions) || 20, 5), 40);
      temperature = 0.5;

      prompt = `Bạn là chuyên gia ra đề thi HSK tiếng Trung. Hãy tạo một đề thi thử HSK cấp độ ${hskLevel} gồm chính xác ${numQuestions} câu hỏi trắc nghiệm (4 đáp án A, B, C, D) bằng tiếng Trung kèm hướng dẫn/câu hỏi rõ ràng cho người Việt học tiếng Trung.
Phân bổ câu hỏi đa dạng gồm: Từ vựng, Ngữ pháp (điền từ vào chỗ trống), và Đọc hiểu ngắn phù hợp đúng trình độ HSK ${hskLevel}.
Yêu cầu trả về ĐÚNG định dạng JSON là một mảng các object, KHÔNG kèm văn bản nào khác ngoài JSON.
Định dạng mẫu:
[
  {
    "section": "Từ vựng" | "Ngữ pháp" | "Đọc hiểu",
    "question": "Nội dung câu hỏi (ví dụ: Chọn từ thích hợp điền vào chỗ trống: 他每天坚持___中文。)",
    "questionHanzi": "Đoạn tiếng Trung liên quan nếu cần đọc/nghe (có thể để chuỗi rỗng nếu không cần)",
    "options": ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"],
    "correctIndex": 0,
    "explanation": "Giải thích ngắn gọn bằng tiếng Việt (kèm pinyin từ khóa) tại sao đáp án đúng."
  }
]
Lưu ý: "correctIndex" là số nguyên từ 0 đến 3.`;
    } else if (action === "annotate") {
      const text = String(body.text || "").trim();
      if (!text) {
        return NextResponse.json({ error: "Vui lòng nhập hoặc dán đoạn văn tiếng Trung." }, { status: 400 });
      }
      if (text.length > 1500) {
        return NextResponse.json({ error: "Đoạn văn tối đa 1500 ký tự." }, { status: 400 });
      }

      prompt = `Bạn là chuyên gia phân tích văn bản tiếng Trung. Hãy xử lý đoạn văn sau (nếu đầu vào là Pinyin thì chuyển sang chữ Hán giản thể chuẩn trước; nếu là chữ Hán thì giữ nguyên).
Tách đoạn văn thành từng từ/cụm từ tự nhiên (giữ nguyên dấu câu và xuống dòng như một token riêng có pinyin rỗng) và dịch nghĩa cả đoạn sang tiếng Việt.
Yêu cầu trả về ĐÚNG 1 JSON object hợp lệ, KHÔNG kèm văn bản nào khác ngoài JSON.
Định dạng bắt buộc:
{
  "translation": "Bản dịch tiếng Việt mượt mà của cả đoạn văn",
  "tokens": [
    {
      "hanzi": "今天",
      "pinyin": "jīntiān",
      "meaning": "hôm nay",
      "hsk": 1
    },
    {
      "hanzi": "，",
      "pinyin": "",
      "meaning": "",
      "hsk": 0
    }
  ]
}
Đoạn văn:
"""
${text}
"""`;
    } else {
      return NextResponse.json({ error: "Hành động không hợp lệ." }, { status: 400 });
    }

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { temperature },
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || "Lỗi gọi AI");
    }

    let resultText = data.candidates?.[0]?.content?.parts?.[0]?.text || "";
    resultText = resultText.replace(/```json/g, "").replace(/```/g, "").trim();

    try {
      const parsed = JSON.parse(resultText);
      if (action === "lookup") {
        return NextResponse.json({ word: parsed });
      }
      if (action === "annotate") {
        return NextResponse.json({ result: parsed });
      }
      return NextResponse.json({ questions: parsed });
    } catch {
      return NextResponse.json(
        { error: "AI trả về sai định dạng, vui lòng thử lại." },
        { status: 500 }
      );
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Lỗi server";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
