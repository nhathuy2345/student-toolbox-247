"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Type,
  AlignLeft,
  Clock,
  Hash,
  FileText,
  Trash2,
  Mic,
  Target,
  Copy,
  Check,
  Sparkles,
  BarChart3,
} from "lucide-react";

const STOP_WORDS = new Set([
  "và", "của", "là", "có", "trong", "cho", "được", "với", "không", "những",
  "các", "một", "này", "đó", "để", "khi", "như", "từ", "về", "trên", "dưới",
  "theo", "vì", "nên", "mà", "thì", "lại", "cũng", "đã", "sẽ", "đang", "bị",
  "do", "tại", "bởi", "the", "and", "is", "in", "to", "of", "a", "for", "on",
  "with", "as", "by", "at", "that", "this", "it", "from", "or", "be", "are",
]);

function formatDuration(totalSeconds: number): string {
  if (totalSeconds <= 0) return "0 giây";
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.round(totalSeconds % 60);
  if (mins === 0) return `${secs} giây`;
  if (secs === 0) return `${mins} phút`;
  return `${mins} phút ${secs} giây`;
}

export default function WordCounter() {
  const [text, setText] = useState("");
  const [readingWpm, setReadingWpm] = useState<number>(200);
  const [wordGoal, setWordGoal] = useState<number>(0);
  const [copied, setCopied] = useState(false);

  const stats = useMemo(() => {
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/) : [];
    const wordCount = words.length;
    const charCount = text.length;
    const charNoSpaceCount = text.replace(/\s/g, "").length;
    const sentenceCount = text.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
    const paragraphCount = text.split(/\n+/).filter((p) => p.trim().length > 0).length;

    const readingSeconds = (wordCount / readingWpm) * 60;
    const speakingSeconds = (wordCount / 130) * 60;

    // Tính tần suất từ khóa (bỏ qua stop words & từ quá ngắn)
    const freqMap = new Map<string, number>();
    for (const raw of words) {
      const clean = raw.toLowerCase().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
      if (clean.length < 2 || STOP_WORDS.has(clean)) continue;
      freqMap.set(clean, (freqMap.get(clean) || 0) + 1);
    }
    const topKeywords = Array.from(freqMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8);

    return {
      wordCount,
      charCount,
      charNoSpaceCount,
      sentenceCount,
      paragraphCount,
      readingText: formatDuration(readingSeconds),
      speakingText: formatDuration(speakingSeconds),
      topKeywords,
    };
  }, [text, readingWpm]);

  const handleCopy = async () => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const cleanExtraSpaces = () => {
    setText((prev) =>
      prev
        .replace(/[ \t]+/g, " ")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
    );
  };

  const goalProgress = wordGoal > 0 ? Math.min(100, Math.round((stats.wordCount / wordGoal) * 100)) : 0;

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans selection:bg-blue-500/30 pb-20">
      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
              <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
            </Link>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Type size={18} className="text-rose-500" /> Đếm từ & Thời gian
            </h1>
          </div>

          <div className="flex items-center gap-2">
            {text && (
              <>
                <button
                  onClick={handleCopy}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition flex items-center gap-1.5"
                >
                  {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                  {copied ? "Đã chép" : "Sao chép"}
                </button>
                <button
                  onClick={() => setText("")}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition flex items-center gap-1.5"
                >
                  <Trash2 size={14} /> Xóa
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-6xl mx-auto px-6 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* CỘT TRÁI: NHẬP VĂN BẢN */}
          <div className="lg:col-span-2 flex flex-col gap-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden h-[560px] flex flex-col">
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-sm font-semibold text-slate-500">
                  <FileText size={16} /> Dán hoặc gõ văn bản của bạn vào đây
                </span>

                {/* Công cụ xử lý nhanh */}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => setText((t) => t.toUpperCase())}
                    disabled={!text}
                    className="px-2 py-1 text-[11px] font-semibold rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-40 transition"
                  >
                    CHỮ HOA
                  </button>
                  <button
                    onClick={() => setText((t) => t.toLowerCase())}
                    disabled={!text}
                    className="px-2 py-1 text-[11px] font-semibold rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-40 transition"
                  >
                    chữ thường
                  </button>
                  <button
                    onClick={cleanExtraSpaces}
                    disabled={!text}
                    className="px-2 py-1 text-[11px] font-semibold rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 disabled:opacity-40 transition flex items-center gap-1"
                  >
                    <Sparkles size={11} /> Chuẩn hóa dấu cách
                  </button>
                </div>
              </div>

              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Bắt đầu nhập hoặc dán bài luận, bài thuyết trình..."
                className="flex-1 w-full p-6 resize-none focus:outline-none bg-transparent dark:text-white text-slate-800 text-base leading-relaxed"
                spellCheck={false}
              />
            </div>

            {/* Từ khóa nổi bật */}
            {stats.topKeywords.length > 0 && (
              <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
                  <BarChart3 size={15} className="text-indigo-500" /> Từ khóa lặp lại nhiều nhất
                </div>
                <div className="flex flex-wrap gap-2">
                  {stats.topKeywords.map(([word, freq]) => (
                    <span
                      key={word}
                      className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
                    >
                      {word}
                      <span className="text-[11px] px-1.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300">
                        {freq}
                      </span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* CỘT PHẢI: THỐNG KÊ */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {/* Số từ */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center gap-2 text-slate-500 mb-2">
                  <Hash size={16} className="text-blue-500" />
                  <span className="text-xs font-bold uppercase tracking-wider">Số từ</span>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white">
                  {stats.wordCount.toLocaleString()}
                </div>
              </div>

              {/* Ký tự */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center gap-2 text-slate-500 mb-2">
                  <Type size={16} className="text-emerald-500" />
                  <span className="text-xs font-bold uppercase tracking-wider">Ký tự</span>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white">
                  {stats.charCount.toLocaleString()}
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  {stats.charNoSpaceCount.toLocaleString()} không dấu cách
                </div>
              </div>

              {/* Câu */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center gap-2 text-slate-500 mb-2">
                  <AlignLeft size={16} className="text-purple-500" />
                  <span className="text-xs font-bold uppercase tracking-wider">Câu</span>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white">
                  {stats.sentenceCount.toLocaleString()}
                </div>
              </div>

              {/* Đoạn văn */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center gap-2 text-slate-500 mb-2">
                  <FileText size={16} className="text-amber-500" />
                  <span className="text-xs font-bold uppercase tracking-wider">Đoạn văn</span>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white">
                  {stats.paragraphCount.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Mục tiêu số từ */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Target size={15} className="text-rose-500" /> Mục tiêu số từ
                </span>
                <input
                  type="number"
                  min={0}
                  step={50}
                  value={wordGoal || ""}
                  onChange={(e) => setWordGoal(Math.max(0, Number(e.target.value)))}
                  placeholder="VD: 500"
                  className="w-24 px-2.5 py-1 text-right text-xs font-bold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-white focus:outline-none focus:border-rose-500"
                />
              </div>
              {wordGoal > 0 && (
                <div>
                  <div className="flex justify-between text-xs font-semibold text-slate-500 mb-1.5">
                    <span>Tiến độ: {goalProgress}%</span>
                    <span>
                      {stats.wordCount >= wordGoal
                        ? "Đã đạt mục tiêu!"
                        : `Còn ${(wordGoal - stats.wordCount).toLocaleString()} từ`}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        goalProgress >= 100 ? "bg-emerald-500" : "bg-rose-500"
                      }`}
                      style={{ width: `${goalProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Thời gian đọc */}
            <div className="bg-linear-to-br from-rose-500 to-orange-500 p-6 rounded-2xl shadow-lg shadow-rose-500/20 text-white">
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2 opacity-90">
                  <Clock size={18} />
                  <span className="text-sm font-bold uppercase tracking-wider">Thời gian đọc</span>
                </div>
                <div className="flex bg-black/15 p-0.5 rounded-lg text-[11px] font-semibold">
                  {[
                    { wpm: 150, label: "Chậm" },
                    { wpm: 200, label: "Vừa" },
                    { wpm: 260, label: "Nhanh" },
                  ].map((opt) => (
                    <button
                      key={opt.wpm}
                      onClick={() => setReadingWpm(opt.wpm)}
                      className={`px-2 py-0.5 rounded-md transition ${
                        readingWpm === opt.wpm ? "bg-white text-rose-600" : "text-white/80 hover:text-white"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="text-3xl font-extrabold">{stats.readingText}</div>
              <p className="text-xs opacity-85 mt-1.5">Tốc độ {readingWpm} từ/phút</p>
            </div>

            {/* Thời gian thuyết trình */}
            <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex items-center gap-2 text-slate-500 mb-1.5">
                <Mic size={16} className="text-indigo-500" />
                <span className="text-xs font-bold uppercase tracking-wider">Thời gian thuyết trình</span>
              </div>
              <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {stats.speakingText}
              </div>
              <p className="text-xs text-slate-400 mt-1">Ước tính tốc độ nói 130 từ/phút</p>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
