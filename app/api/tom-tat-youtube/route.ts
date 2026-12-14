import { NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import { checkRateLimit } from "@/lib/rate-limit";
import { getLimit, PlanType } from "@/lib/plans";
import { saveAiHistory } from "@/lib/db";

export const maxDuration = 60;

type CaptionTrack = {
  baseUrl: string;
  languageCode?: string;
  kind?: string;
  name?: { simpleText?: string };
};

type Cue = { start: number; text: string };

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
    const match = url.match(/(?:v=|youtu\.be\/|shorts\/|live\/|embed\/)([a-zA-Z0-9_-]{11})/);
    if (match) return match[1];
  }
  const plain = url.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(plain)) return plain;
  return null;
}

function formatSeconds(sec: number): string {
  const total = Math.max(0, Math.floor(sec));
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
    .replace(/&#x27;/gi, "'")
    .replace(/\n/g, " ");
}

function extractBalancedJson(source: string, startIdx: number): string | null {
  const start = source.indexOf("{", startIdx);
  if (start < 0) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < source.length; i++) {
    const c = source[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return source.slice(start, i + 1);
    }
  }
  return null;
}

function parsePlayerResponse(html: string): Record<string, unknown> | null {
  const marker = "ytInitialPlayerResponse";
  const idx = html.indexOf(marker);
  if (idx < 0) return null;
  const eq = html.indexOf("=", idx);
  if (eq < 0) return null;
  const raw = extractBalancedJson(html, eq);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
}

function pickCaptionTracks(html: string): CaptionTrack[] {
  const player = parsePlayerResponse(html);
  const captions = player?.captions as
    | {
        playerCaptionsTracklistRenderer?: { captionTracks?: CaptionTrack[] };
      }
    | undefined;
  const fromPlayer = captions?.playerCaptionsTracklistRenderer?.captionTracks;
  if (fromPlayer?.length) return fromPlayer;

  const needle = '"captionTracks"';
  const idx = html.indexOf(needle);
  if (idx < 0) return [];
  const start = html.indexOf("[", idx);
  if (start < 0) return [];
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < html.length; i++) {
    const c = html[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "[") depth++;
    else if (c === "]") {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(html.slice(start, i + 1)) as CaptionTrack[];
        } catch {
          return [];
        }
      }
    }
  }
  return [];
}

function scoreTrack(track: CaptionTrack): number {
  const lang = (track.languageCode || "").toLowerCase();
  const asr = track.kind === "asr" ? 0 : 8;
  if (lang === "vi" || lang.startsWith("vi")) return 50 + asr;
  if (lang === "en" || lang.startsWith("en")) return 30 + asr;
  return 10 + asr;
}

function parseXmlCues(xml: string): Cue[] {
  const cues: Cue[] = [];
  const regex = /<text start="([^"]+)"[^>]*>([\s\S]*?)<\/text>/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(xml)) !== null) {
    const startSec = parseFloat(match[1]);
    const text = decodeHtmlEntities(match[2].replace(/<[^>]+>/g, "")).trim();
    if (text) cues.push({ start: startSec, text });
  }
  return cues;
}

function parseJson3Cues(raw: string): Cue[] {
  try {
    const data = JSON.parse(raw) as {
      events?: Array<{ tStartMs?: number; segs?: Array<{ utf8?: string }> }>;
    };
    const cues: Cue[] = [];
    for (const ev of data.events || []) {
      const text = (ev.segs || [])
        .map((s) => s.utf8 || "")
        .join("")
        .replace(/\n/g, " ")
        .trim();
      if (!text || text === "\n") continue;
      cues.push({ start: (ev.tStartMs || 0) / 1000, text });
    }
    return cues;
  } catch {
    return [];
  }
}

async function fetchCuesFromTrack(baseUrl: string): Promise<Cue[]> {
  const url = baseUrl.replace(/\\u0026/g, "&");
  const attempts = [url, url.includes("fmt=") ? url : `${url}&fmt=json3`];
  for (const attempt of attempts) {
    const res = await fetch(attempt, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36",
        "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
      },
    });
    if (!res.ok) continue;
    const body = await res.text();
    const cues = body.trim().startsWith("{") ? parseJson3Cues(body) : parseXmlCues(body);
    if (cues.length) return cues;
  }
  return [];
}

function compactTranscript(cues: Cue[], maxChars = 70000): string {
  if (!cues.length) return "";
  const WINDOW = 25;
  const chunks: string[] = [];
  let bucketStart = cues[0].start;
  let buf: string[] = [];
  for (const cue of cues) {
    if (cue.start - bucketStart >= WINDOW && buf.length) {
      chunks.push(`[${formatSeconds(bucketStart)}] ${buf.join(" ")}`);
      bucketStart = cue.start;
      buf = [cue.text];
    } else {
      buf.push(cue.text);
    }
  }
  if (buf.length) chunks.push(`[${formatSeconds(bucketStart)}] ${buf.join(" ")}`);

  const text = chunks.join("\n");
  if (text.length <= maxChars) return text;

  const ratio = maxChars / text.length;
  const keep = Math.max(48, Math.floor(chunks.length * ratio));
  const step = chunks.length / keep;
  const sampled: string[] = [];
  for (let i = 0; i < keep; i++) {
    sampled.push(chunks[Math.min(chunks.length - 1, Math.floor(i * step))]);
  }
  return sampled.join("\n");
}

function extractOgMeta(html: string, property: string): string {
  const match = html.match(
    new RegExp(`<meta[^>]+property="${property}"[^>]+content="([^"]+)"`, "i")
  );
  return match?.[1] ? decodeHtmlEntities(match[1]) : "";
}

function extractOgTitle(html: string): string {
  const og = extractOgMeta(html, "og:title").replace(" - YouTube", "").trim();
  if (og) return og;
  const t = html.match(/<title>([^<]+)<\/title>/i);
  return decodeHtmlEntities(t?.[1] || "").replace(" - YouTube", "").trim();
}

async function fetchYoutubeLecture(videoId: string): Promise<{
  transcript: string;
  videoTitle: string;
  description: string;
  hasCaptions: boolean;
}> {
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
  const videoTitle = extractOgTitle(html);
  const description = extractOgMeta(html, "og:description").slice(0, 1500);
  const tracks = pickCaptionTracks(html).slice().sort((a, b) => scoreTrack(b) - scoreTrack(a));

  for (const track of tracks.slice(0, 4)) {
    if (!track.baseUrl) continue;
    const cues = await fetchCuesFromTrack(track.baseUrl);
    if (cues.length) {
      return {
        transcript: compactTranscript(cues),
        videoTitle,
        description,
        hasCaptions: true,
      };
    }
  }

  return { transcript: "", videoTitle, description, hasCaptions: false };
}

function parseModelJson(rawText: string): Record<string, unknown> {
  try {
    return JSON.parse(rawText) as Record<string, unknown>;
  } catch {
    const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/, "").trim();
    return JSON.parse(cleaned) as Record<string, unknown>;
  }
}

function buildStudyPrompt(opts: {
  videoTitle: string;
  description: string;
  transcript: string;
  hasCaptions: boolean;
  watchingVideo: boolean;
}): string {
  const sourceHint = opts.watchingVideo
    ? opts.hasCaptions
      ? "Bạn đang XEM/NGHE video (hình + tiếng). Transcript phụ đề chỉ là gợi ý phụ — ưu tiên nội dung thật trên video."
      : "Video KHÔNG có phụ đề. Bạn PHẢI xem hình (slide, bảng, demo) và nghe lời giảng để soạn ghi chú. Đây vẫn có thể là bài học đầy đủ."
    : "Không gửi được luồng video; hãy dựa vào transcript/mô tả người dùng cung cấp.";

  const transcriptBlock = opts.transcript
    ? `Transcript phụ đề (nếu có, mốc [MM:SS] là thời điểm thật):\n"""\n${opts.transcript}\n"""`
    : "Không có transcript/phụ đề.";

  return `Bạn là trợ lý học tập. ${sourceHint}

Tiêu đề: ${opts.videoTitle || "(không có)"}
Mô tả YouTube: ${opts.description || "(không có)"}
${transcriptBlock}

Bước 1 — Phân loại video (lecture, tutorial, language_lesson, exam_review, coding_demo, talk, other).
Bước 2 — Quyết định công cụ học nào THỰC SỰ hữu ích cho video này (không nhồi mọi thứ nếu không hợp).
Bước 3 — Soạn nội dung các công cụ đó bằng tiếng Việt, bám sát kiến thức trong video (kể cả chữ trên slide).

Trả JSON (không markdown) đúng cấu trúc:
{
  "analysis": {
    "contentType": "lecture",
    "contentTypeLabel": "Bài giảng / Hướng dẫn làm / Học ngôn ngữ / Ôn thi / Demo code / Talk / Khác",
    "hasSpeech": true,
    "hasSlides": false,
    "noCaptions": ${opts.hasCaptions ? "false" : "true"},
    "sourceUsed": "video_av",
    "features": [
      { "id": "notes", "label": "Ghi chú ôn thi", "why": "Lý do công cụ này hữu ích với video này" }
    ],
    "limitation": ""
  },
  "title": "Chủ đề rõ ràng",
  "summary": "8-12 câu tóm tắt toàn bộ nội dung thật của video",
  "takeaways": ["ý cần nhớ"],
  "outline": [{ "heading": "Phần", "points": ["ý chi tiết"] }],
  "glossary": [{ "term": "", "definition": "" }],
  "formulas": [],
  "steps": [{ "time": "MM:SS", "title": "Bước", "detail": "Làm gì" }],
  "vocab": [{ "word": "", "meaning": "", "example": "" }],
  "codeSnippets": [{ "language": "", "code": "", "explanation": "" }],
  "timestamps": [{ "time": "MM:SS", "topic": "", "keyPoint": "" }],
  "quiz": [{ "question": "", "options": ["A","B","C","D"], "answerIndex": 0, "explanation": "" }]
}

Quy tắc:
- features.id chỉ lấy từ: notes, quiz, timestamps, glossary, formulas, steps, vocab, code.
- Mảng không phù hợp thì để [].
- timestamps 6-12 mốc khớp video.
- quiz 5-6 câu nếu nội dung mang tính học; nếu video giải trí thì quiz=[] và ghi limitation.
- sourceUsed: "video_av" nếu xem video, "captions" nếu chỉ transcript, "both" nếu cả hai, "transcript_manual" nếu user dán tay.`;
}

async function callGeminiJson(
  apiKey: string,
  model: string,
  parts: unknown[],
  maxOutputTokens: number
): Promise<Record<string, unknown>> {
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: {
          temperature: 0.25,
          maxOutputTokens,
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
  return parseModelJson(rawText);
}

function buildNotesMarkdown(parsed: Record<string, unknown>, videoTitle: string, url?: string): string {
  const title = String(parsed.title || videoTitle || "Ghi chú bài giảng");
  const lines: string[] = [`# ${title}`];
  if (url) lines.push("", `Nguồn: ${url}`);
  if (parsed.summary) {
    lines.push("", "## Tóm tắt cốt lõi", "", String(parsed.summary));
  }
  const takeaways = Array.isArray(parsed.takeaways) ? parsed.takeaways : [];
  if (takeaways.length) {
    lines.push("", "## Ý chính cần nhớ");
    takeaways.forEach((item) => lines.push(`- ${String(item)}`));
  }
  const outline = Array.isArray(parsed.outline) ? parsed.outline : [];
  if (outline.length) {
    lines.push("", "## Dàn ý / Ghi chú chi tiết");
    for (const section of outline) {
      const s = section as { heading?: string; points?: string[] };
      lines.push("", `### ${s.heading || "Phần"}`);
      (s.points || []).forEach((p) => lines.push(`- ${p}`));
    }
  }
  const glossary = Array.isArray(parsed.glossary) ? parsed.glossary : [];
  if (glossary.length) {
    lines.push("", "## Thuật ngữ");
    for (const g of glossary) {
      const item = g as { term?: string; definition?: string };
      lines.push(`- **${item.term || ""}**: ${item.definition || ""}`);
    }
  }
  const formulas = Array.isArray(parsed.formulas) ? parsed.formulas : [];
  if (formulas.length) {
    lines.push("", "## Công thức / Định lý");
    formulas.forEach((f) => lines.push(`- ${String(f)}`));
  }
  const timestamps = Array.isArray(parsed.timestamps) ? parsed.timestamps : [];
  if (timestamps.length) {
    lines.push("", "## Mốc thời gian");
    for (const t of timestamps) {
      const item = t as { time?: string; topic?: string; keyPoint?: string };
      lines.push(`- [${item.time}] **${item.topic}** — ${item.keyPoint}`);
    }
  }
  const steps = Array.isArray(parsed.steps) ? parsed.steps : [];
  if (steps.length) {
    lines.push("", "## Các bước thực hiện");
    steps.forEach((s, i) => {
      const item = s as { time?: string; title?: string; detail?: string };
      lines.push(`${i + 1}. ${item.time ? `[${item.time}] ` : ""}**${item.title || "Bước"}** — ${item.detail || ""}`);
    });
  }
  const vocab = Array.isArray(parsed.vocab) ? parsed.vocab : [];
  if (vocab.length) {
    lines.push("", "## Từ vựng");
    vocab.forEach((v) => {
      const item = v as { word?: string; meaning?: string; example?: string };
      lines.push(`- **${item.word}**: ${item.meaning}${item.example ? ` _(vd: ${item.example})_` : ""}`);
    });
  }
  const codeSnippets = Array.isArray(parsed.codeSnippets) ? parsed.codeSnippets : [];
  if (codeSnippets.length) {
    lines.push("", "## Đoạn code / thao tác");
    codeSnippets.forEach((c) => {
      const item = c as { language?: string; code?: string; explanation?: string };
      lines.push("", `\`\`\`${item.language || ""}`, item.code || "", "```");
      if (item.explanation) lines.push(item.explanation);
    });
  }
  const quiz = Array.isArray(parsed.quiz) ? parsed.quiz : [];
  if (quiz.length) {
    lines.push("", "## Câu hỏi ôn tập");
    quiz.forEach((q, i) => {
      const item = q as {
        question?: string;
        options?: string[];
        answerIndex?: number;
        explanation?: string;
      };
      lines.push("", `**Câu ${i + 1}.** ${item.question}`);
      (item.options || []).forEach((opt, oi) => {
        const mark = oi === item.answerIndex ? " (đúng)" : "";
        lines.push(`  ${String.fromCharCode(65 + oi)}. ${opt}${mark}`);
      });
      if (item.explanation) lines.push(`  *Giải thích:* ${item.explanation}`);
    });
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

    const pasted = typeof manualTranscript === "string" ? manualTranscript.trim() : "";
    const videoId: string | null = url ? extractVideoId(String(url)) : null;
    const watchUrl = videoId ? `https://www.youtube.com/watch?v=${videoId}` : "";

    if (!pasted && !videoId) {
      return NextResponse.json(
        { error: "Vui lòng dán link YouTube hoặc nội dung transcript." },
        { status: 400 }
      );
    }
    if (url && String(url).trim() && !videoId) {
      return NextResponse.json(
        { error: "Link YouTube không hợp lệ. Hãy kiểm tra lại URL." },
        { status: 400 }
      );
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "Chưa cấu hình GEMINI_API_KEY." }, { status: 500 });
    }

    let transcript = pasted;
    let videoTitle = "";
    let description = "";
    let hasCaptions = Boolean(pasted);
    let usedVideoStream = false;

    if (videoId && !pasted) {
      const lecture = await fetchYoutubeLecture(videoId);
      transcript = lecture.transcript;
      videoTitle = lecture.videoTitle;
      description = lecture.description;
      hasCaptions = lecture.hasCaptions;
    } else if (videoId && pasted) {
      try {
        const lecture = await fetchYoutubeLecture(videoId);
        videoTitle = lecture.videoTitle;
        description = lecture.description;
      } catch {
        /* metadata is optional when user pasted transcript */
      }
    }

    const prompt = buildStudyPrompt({
      videoTitle,
      description,
      transcript,
      hasCaptions,
      watchingVideo: Boolean(watchUrl),
    });

    let parsed: Record<string, unknown>;
    if (watchUrl) {
      try {
        parsed = await callGeminiJson(
          apiKey,
          "gemini-3.5-flash",
          [
            {
              fileData: {
                fileUri: watchUrl,
                mimeType: "video/mp4",
              },
            },
            { text: prompt },
          ],
          8192
        );
        usedVideoStream = true;
      } catch (videoErr) {
        console.error("YouTube video-stream analysis failed, falling back:", videoErr);
        if (!transcript) {
          throw new Error(
            "Không xem được video (có thể video riêng tư/giới hạn) và cũng không có phụ đề. Hãy dán transcript hoặc dùng video công khai."
          );
        }
        parsed = await callGeminiJson(
          apiKey,
          "gemini-3.5-flash-lite",
          [{ text: buildStudyPrompt({ videoTitle, description, transcript, hasCaptions, watchingVideo: false }) }],
          8192
        );
      }
    } else {
      parsed = await callGeminiJson(apiKey, "gemini-3.5-flash-lite", [{ text: prompt }], 8192);
    }

    if (videoTitle && !parsed.title) parsed.title = videoTitle;
    const analysis = (parsed.analysis && typeof parsed.analysis === "object"
      ? parsed.analysis
      : {}) as Record<string, unknown>;
    if (!analysis.sourceUsed) {
      analysis.sourceUsed = usedVideoStream ? (hasCaptions ? "both" : "video_av") : pasted ? "transcript_manual" : "captions";
    }
    if (analysis.noCaptions === undefined) analysis.noCaptions = !hasCaptions && Boolean(videoId);
    parsed.analysis = analysis;

    const notesMarkdown = buildNotesMarkdown(parsed, videoTitle, url || watchUrl);
    parsed.notesMarkdown = notesMarkdown;

    if (userId) {
      saveAiHistory({
        userId,
        tool: "Tóm tắt YouTube",
        title: String(parsed.title || videoTitle || "Bài giảng YouTube").slice(0, 140),
        inputPreview: String(url || "transcript thủ công").slice(0, 180),
        output: notesMarkdown,
      }).catch((err) => console.error("[History] Failed to save YouTube summary:", err));
    }

    return NextResponse.json({
      result: parsed,
      videoId,
      videoTitle,
      remaining: rateLimitResult.remaining,
    });
  } catch (error: unknown) {
    console.error("YouTube Summarizer Error:", error);
    const message = error instanceof Error ? error.message : "Đã xảy ra lỗi khi tóm tắt video.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
