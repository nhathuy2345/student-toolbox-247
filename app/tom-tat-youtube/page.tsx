"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  HelpCircle,
  Lightbulb,
  ListTree,
  Loader2,
  Sparkles,
  Video,
  XCircle,
} from "lucide-react";
import { QuotaBanner } from "@/app/components/QuotaBanner";
import { ExportResultBar } from "@/app/components/ExportResultBar";

interface TimestampItem {
  time: string;
  topic: string;
  keyPoint: string;
}

interface QuizItem {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

interface OutlineSection {
  heading: string;
  points: string[];
}

interface GlossaryItem {
  term: string;
  definition: string;
}

interface AnalysisFeature {
  id: string;
  label: string;
  why?: string;
}

interface AnalysisInfo {
  contentType?: string;
  contentTypeLabel?: string;
  hasSpeech?: boolean;
  hasSlides?: boolean;
  noCaptions?: boolean;
  sourceUsed?: string;
  features?: AnalysisFeature[];
  limitation?: string;
}

interface StepItem {
  time?: string;
  title: string;
  detail: string;
}

interface VocabItem {
  word: string;
  meaning: string;
  example?: string;
}

interface CodeSnippet {
  language?: string;
  code: string;
  explanation?: string;
}

interface SummaryResult {
  title: string;
  summary: string;
  takeaways?: string[];
  outline?: OutlineSection[];
  glossary?: GlossaryItem[];
  formulas?: string[];
  steps?: StepItem[];
  vocab?: VocabItem[];
  codeSnippets?: CodeSnippet[];
  timestamps: TimestampItem[];
  quiz: QuizItem[];
  notesMarkdown?: string;
  analysis?: AnalysisInfo;
}

type TabId = "tom-tat" | "ghi-chu" | "buoc" | "tu-vung" | "code" | "moc" | "quiz";

function parseTimestamp(t: string): number {
  const parts = String(t || "")
    .trim()
    .split(":")
    .map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n))) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

function extractClientVideoId(url: string): string | null {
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
  return null;
}

export default function TomTatYoutubePage() {
  const [url, setUrl] = useState("");
  const [manualTranscript, setManualTranscript] = useState("");
  const [showManual, setShowManual] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SummaryResult | null>(null);
  const [videoId, setVideoId] = useState<string | null>(null);
  const [seek, setSeek] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [tab, setTab] = useState<TabId>("tom-tat");
  const [quotaRefresh, setQuotaRefresh] = useState(0);

  const handleSummarize = async () => {
    if (!url.trim() && !manualTranscript.trim()) {
      setError("Vui lòng dán link YouTube hoặc nội dung transcript.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);
    setSelectedAnswers({});
    setTab("tom-tat");
    setSeek(0);

    try {
      const res = await fetch("/api/tom-tat-youtube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, manualTranscript }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể tóm tắt video.");
      }
      setResult(data.result);
      setVideoId(data.videoId || extractClientVideoId(url));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi.");
    } finally {
      setLoading(false);
      setQuotaRefresh((n) => n + 1);
    }
  };

  const jumpTo = (time: string) => {
    const seconds = parseTimestamp(time);
    setSeek(seconds);
    if (videoId) {
      document.getElementById("lecture-player")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const exportText = useMemo(() => result?.notesMarkdown || "", [result]);

  const quizScore = useMemo(() => {
    if (!result?.quiz?.length) return null;
    const answered = Object.keys(selectedAnswers).length;
    if (!answered) return null;
    const correct = result.quiz.reduce(
      (acc, q, i) => acc + (selectedAnswers[i] === q.answerIndex ? 1 : 0),
      0
    );
    return { answered, correct, total: result.quiz.length };
  }, [result, selectedAnswers]);

  const tabs: { id: TabId; label: string; icon: typeof BookOpen; count?: number }[] = [
    { id: "tom-tat", label: "Tóm tắt", icon: BookOpen },
    { id: "ghi-chu", label: "Ghi chú ôn thi", icon: ListTree, count: result?.outline?.length },
    { id: "moc", label: "Mốc thời gian", icon: Clock, count: result?.timestamps?.length },
    { id: "quiz", label: "Quiz ôn tập", icon: HelpCircle, count: result?.quiz?.length },
  ];

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans pb-20">
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center gap-4">
          <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
            <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
          </Link>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Video size={18} className="text-red-500" /> Tóm tắt Video bài giảng YouTube
          </h1>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 pt-8 space-y-6">
        <QuotaBanner toolType="aiTools" refreshKey={quotaRefresh} rateLimitError={error || undefined} />

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Dán link YouTube — AI xem hình và nghe tiếng (kể cả video không có phụ đề), nhận loại bài học
            rồi sinh đúng công cụ phù hợp: ghi chú, bước làm, từ vựng, quiz, mốc tua video.
          </p>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://www.youtube.com/watch?v=..."
              className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-red-500"
            />
            <button
              onClick={handleSummarize}
              disabled={loading}
              className="px-6 py-3 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 disabled:opacity-50 font-semibold text-white flex items-center justify-center gap-2 transition cursor-pointer shrink-0 shadow-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Đang xem video...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Phân tích bài học
                </>
              )}
            </button>
          </div>

          <div>
            <button
              type="button"
              onClick={() => setShowManual((v) => !v)}
              className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 underline cursor-pointer"
            >
              {showManual ? "Ẩn ô dán transcript (tùy chọn)" : "Muốn bổ sung transcript thủ công? (không bắt buộc)"}
            </button>
            {showManual && (
              <textarea
                value={manualTranscript}
                onChange={(e) => setManualTranscript(e.target.value)}
                placeholder="Dán nội dung transcript hoặc ghi chép bài giảng vào đây..."
                rows={5}
                className="mt-2 w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs text-slate-900 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-red-500"
              />
            )}
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 text-sm">
              {error}
            </div>
          )}
        </div>

        {result && (
          <div className="space-y-6">
            {videoId && (
              <div
                id="lecture-player"
                className="overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-black shadow-sm aspect-video"
              >
                <iframe
                  key={`${videoId}-${seek}`}
                  src={`https://www.youtube.com/embed/${videoId}?start=${seek}&rel=0`}
                  title={result.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full"
                />
              </div>
            )}

            <div className="space-y-2">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{result.title}</h2>
              {exportText && (
                <ExportResultBar
                  content={exportText}
                  title={result.title}
                  filename="ghi-chu-bai-giang-youtube"
                />
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {tabs.map((item) => {
                const Icon = item.icon;
                const active = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTab(item.id)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition cursor-pointer ${
                      active
                        ? "bg-red-600 text-white shadow-sm"
                        : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:border-red-300"
                    }`}
                  >
                    <Icon size={15} />
                    {item.label}
                    {item.count ? (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${active ? "bg-white/20" : "bg-slate-100 dark:bg-slate-800"}`}>
                        {item.count}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            {tab === "tom-tat" && (
              <div className="space-y-4">
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3 shadow-sm">
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm font-semibold">
                    <BookOpen className="w-4 h-4" />
                    Tóm tắt cốt lõi
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                    {result.summary}
                  </p>
                </div>

                {result.takeaways && result.takeaways.length > 0 && (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3 shadow-sm">
                    <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 text-sm font-semibold">
                      <Lightbulb className="w-4 h-4" />
                      Ý chính cần nhớ khi thi
                    </div>
                    <ul className="space-y-2">
                      {result.takeaways.map((item, idx) => (
                        <li
                          key={idx}
                          className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed flex gap-2"
                        >
                          <span className="text-amber-500 font-bold shrink-0">{idx + 1}.</span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {tab === "ghi-chu" && (
              <div className="space-y-4">
                {result.outline?.map((section, idx) => (
                  <div
                    key={idx}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3 shadow-sm"
                  >
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      {idx + 1}. {section.heading}
                    </h3>
                    <ul className="space-y-1.5">
                      {(section.points || []).map((p, pi) => (
                        <li key={pi} className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed pl-3 border-l-2 border-red-200 dark:border-red-900">
                          {p}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}

                {result.glossary && result.glossary.length > 0 && (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3 shadow-sm">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Thuật ngữ</h3>
                    <dl className="space-y-3">
                      {result.glossary.map((g, i) => (
                        <div key={i}>
                          <dt className="text-sm font-semibold text-red-600 dark:text-red-400">{g.term}</dt>
                          <dd className="text-sm text-slate-600 dark:text-slate-400 mt-0.5">{g.definition}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                {result.formulas && result.formulas.length > 0 && (
                  <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3 shadow-sm">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">Công thức / Định lý</h3>
                    <ul className="space-y-2">
                      {result.formulas.map((f, i) => (
                        <li
                          key={i}
                          className="text-sm font-mono text-slate-800 dark:text-slate-200 bg-slate-50 dark:bg-slate-950 rounded-lg px-3 py-2 border border-slate-200 dark:border-slate-800"
                        >
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {tab === "moc" && result.timestamps?.length > 0 && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 text-sm font-semibold">
                  <Clock className="w-4 h-4" />
                  Các mốc thời gian chính {videoId ? "— bấm để tua video" : ""}
                </div>
                <div className="space-y-3">
                  {result.timestamps.map((item, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => jumpTo(item.time)}
                      className="w-full text-left flex flex-col sm:flex-row sm:items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500 transition cursor-pointer"
                    >
                      <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-mono text-xs font-semibold shrink-0 w-fit">
                        {item.time}
                      </span>
                      <div className="space-y-1">
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.topic}</div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.keyPoint}</p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === "quiz" && result.quiz?.length > 0 && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 text-sm font-semibold">
                    <HelpCircle className="w-4 h-4" />
                    Bộ câu hỏi ôn tập ({result.quiz.length} câu)
                  </div>
                  {quizScore && (
                    <span className="text-xs text-slate-500">
                      Đúng {quizScore.correct}/{quizScore.answered} đã trả lời
                      {quizScore.answered === quizScore.total ? ` · ${Math.round((quizScore.correct / quizScore.total) * 100)}%` : ""}
                    </span>
                  )}
                </div>
                <div className="space-y-4">
                  {result.quiz.map((q, qIdx) => {
                    const chosen = selectedAnswers[qIdx];
                    const hasAnswered = chosen !== undefined;
                    return (
                      <div
                        key={qIdx}
                        className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3"
                      >
                        <div className="text-sm font-medium text-slate-900 dark:text-slate-100">
                          Câu {qIdx + 1}: {q.question}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, oIdx) => {
                            const isSelected = chosen === oIdx;
                            const isCorrect = oIdx === q.answerIndex;
                            let btnClass =
                              "border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/60 hover:border-slate-400 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300";
                            if (hasAnswered) {
                              if (isCorrect) {
                                btnClass =
                                  "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-200";
                              } else if (isSelected) {
                                btnClass = "border-rose-500 bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-200";
                              }
                            }
                            return (
                              <button
                                key={oIdx}
                                type="button"
                                onClick={() =>
                                  setSelectedAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))
                                }
                                className={`text-left text-xs p-3 rounded-lg border transition flex items-center justify-between gap-2 cursor-pointer ${btnClass}`}
                              >
                                <span>{opt}</span>
                                {hasAnswered && isCorrect && (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                )}
                                {hasAnswered && isSelected && !isCorrect && (
                                  <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                        {hasAnswered && q.explanation && (
                          <p className="text-xs text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900/80 p-2.5 rounded-lg border border-slate-200 dark:border-slate-800">
                            <span className="font-semibold text-slate-800 dark:text-slate-300">Giải thích: </span>
                            {q.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
