import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getLimit, PlanType } from "@/lib/plans";

function extractVideoId(url: string): string | null {
  try {
    const parsed = new URL(url.trim());
    if (parsed.hostname.includes("youtu.be")) {
      return parsed.pathname.slice(1).split("/")[0] || null;
    }
    if (parsed.hostname.includes("youtube.com")) {
      const v = parsed.searchParams.get("v");
      if (v) return v;
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (parts[0] === "shorts" || parts[0] === "live" || parts[0] === "embed") {
        return parts[1] || null;
      }
    }
  } catch {
    // Fallback regex for plain IDs or malformed URLs
    const match = url.match(/(?:v=|youtu\.be\/|shorts\/|live\/)([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];
  }
  return null;
}

function formatSeconds(sec: number): string {
  const total = Math.floor(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  }
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n/g, " ");
}

async function fetchYoutubeTranscript(videoId: string): Promise<string> {
  const pageRes = await fetch(`https://www.youtube.com/watch?v=${videoId}`, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
      "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
    },
  });

  if (!pageRes.ok) {
    throw new Error("Không thể truy cập video YouTube này.");
  }

  const html = await pageRes.text();
  const captionMatch = html.match(/"captionTracks":(\[.*?\])/);
  if (!captionMatch) {
    throw new Error(
      "Video này chưa bật phụ đề (CC/Transcript) hoặc bị giới hạn truy cập. Bạn có thể dán trực tiếp nội dung transcript vào ô bên dưới."
    );
  }

  const tracks = JSON.parse(captionMatch[1]) as Array<{
    baseUrl: string;
    languageCode: string;
  }>;

  if (!tracks.length) {
    throw new Error("Không tìm thấy phụ đề cho video này.");
  }

  const preferred =
    tracks.find((t) => t.languageCode === "vi") ||
    tracks.find((t) => t.languageCode.startsWith("en")) ||
    tracks[0];

  const transcriptRes = await fetch(preferred.baseUrl);
  if (!transcriptRes.ok) {
    throw new Error("Không thể tải phụ đề từ YouTube.");
  }

  const xml = await transcriptRes.text();
  const lines: string[] = [];
  const regex = /<text start="([^"]+)"[^>]*>([\s\S]*?)<\/text>/g;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(xml)) !== null) {
    const startSec = parseFloat(match[1]);
    const text = decodeHtmlEntities(match[2].replace(/<[^>]+>/g, "")).trim();
    if (text) {
      lines.push(`[${formatSeconds(startSec)}] ${text}`);
    }
  }

  if (!lines.length) {
    throw new Error("Phụ đề video trống.");
  }

  return lines.join("\n");
}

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

    const { url, manualTranscript } = await req.json();

    let transcript = manualTranscript?.trim() || "";
    if (!transcript) {
      if (!url || !url.trim()) {
        return NextResponse.json(
          { error: "Vui lòng dán link YouTube hoặc nội dung transcript." },
          { status: 400 }
        );
      }
      const videoId = extractVideoId(url);
      if (!videoId) {
        return NextResponse.json(
          { error: "Link YouTube không hợp lệ. Hãy kiểm tra lại URL." },
          { status: 400 }
        );
      }
      transcript = await fetchYoutubeTranscript(videoId);
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Chưa cấu hình GEMINI_API_KEY." }, { status: 500 });
    }

    // Safely cap transcript length for very long lectures
    const trimmedTranscript = transcript.slice(0, 35000);

    const prompt = `Bạn là trợ lý học tập đại học chuyên tóm tắt bài giảng. Dưới đây là transcript (kèm mốc thời gian nếu có) của một video bài giảng:

"""
${trimmedTranscript}
"""

Hãy phân tích và trả về JSON hợp lệ (KHÔNG bọc trong \`\`\`json) theo đúng cấu trúc sau:
{
  "title": "Tiêu đề/Chủ đề chính của bài giảng",
  "summary": "Tóm tắt cốt lõi bài giảng trong 3-5 câu súc tích bằng tiếng Việt",
  "timestamps": [
    {
      "time": "MM:SS",
      "topic": "Tên phần/chủ đề",
      "keyPoint": "Ý chính cần nhớ trong phần này"
    }
  ],
  "quiz": [
    {
      "question": "Câu hỏi ôn tập trắc nghiệm bám sát nội dung video",
      "options": ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"],
      "answerIndex": 0,
      "explanation": "Giải thích ngắn gọn tại sao đáp án này đúng"
    }
  ]
}
Yêu cầu: Tạo 5-8 mốc thời gian chính và 5 câu hỏi ôn tập chất lượng.`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3,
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
    console.error("YouTube Summarizer Error:", error);
    const message = error instanceof Error ? error.message : "Đã xảy ra lỗi khi tóm tắt video.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
