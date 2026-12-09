"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  HelpCircle,
  Loader2,
  Sparkles,
  Video,
  XCircle,
} from "lucide-react";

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

interface SummaryResult {
  title: string;
  summary: string;
  timestamps: TimestampItem[];
  quiz: QuizItem[];
}

export default function TomTatYoutubePage() {
  const [url, setUrl] = useState("");
  const [manualTranscript, setManualTranscript] = useState("");
  const [showManual, setShowManual] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SummaryResult | null>(null);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});

  const handleSummarize = async () => {
    if (!url.trim() && !manualTranscript.trim()) {
      setError("Vui lòng dán link YouTube hoặc nội dung transcript.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);
    setSelectedAnswers({});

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
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi.");
    } finally {
      setLoading(false);
    }
  };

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
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Dán link bài giảng YouTube — tự động lấy transcript, chia mốc thời gian, tóm tắt ý cốt lõi và tạo bộ câu hỏi ôn tập.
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
                  Đang xử lý...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Tóm tắt & Tạo Quiz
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
              {showManual ? "Ẩn ô dán transcript thủ công" : "Video không có phụ đề? Dán transcript thủ công"}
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
            {/* Summary */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-3 shadow-sm">
              <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm font-semibold">
                <BookOpen className="w-4 h-4" />
                Tóm tắt cốt lõi
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">{result.title}</h2>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                {result.summary}
              </p>
            </div>

            {/* Timestamps */}
            {result.timestamps?.length > 0 && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
                <div className="flex items-center gap-2 text-blue-600 dark:text-blue-400 text-sm font-semibold">
                  <Clock className="w-4 h-4" />
                  Các mốc thời gian chính
                </div>
                <div className="space-y-3">
                  {result.timestamps.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col sm:flex-row sm:items-start gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800"
                    >
                      <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-blue-100 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300 font-mono text-xs font-semibold shrink-0 w-fit">
                        {item.time}
                      </span>
                      <div className="space-y-1">
                        <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">{item.topic}</div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.keyPoint}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quiz */}
            {result.quiz?.length > 0 && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-sm">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400 text-sm font-semibold">
                  <HelpCircle className="w-4 h-4" />
                  Bộ câu hỏi ôn tập ({result.quiz.length} câu)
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
                                btnClass = "border-emerald-500 bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-200";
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
