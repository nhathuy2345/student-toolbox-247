"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Search,
  Volume2,
  PenTool,
  Headphones,
  BookOpen,
  RotateCcw,
  Eye,
  EyeOff,
  CheckCircle2,
  XCircle,
  Sparkles,
  RefreshCw,
  Clock,
  GraduationCap,
  Loader2,
  AlertCircle,
  Languages,
} from "lucide-react";
import { CHINESE_WORDS, ChineseWord, ExamQuestion } from "./data";

type TabType = "lookup" | "write" | "quiz" | "exam" | "annotator";
type HskFilterType = "all" | 1 | 2 | 3 | 4 | 5 | 6 | "7-9";

interface AnnotatedToken {
  hanzi: string;
  pinyin: string;
  meaning: string;
  hsk: number;
}

const EXAM_DURATION_SECONDS = 60 * 60; // 60 phút

function speakChinese(text: string, rate = 0.85) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "zh-CN";
  utterance.rate = rate;
  window.speechSynthesis.speak(utterance);
}

function formatTimer(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function HocTiengTrungPage() {
  const [activeTab, setActiveTab] = useState<TabType>("lookup");

  // --- Tab 1: Lookup & Breakdown + AI ---
  const [words, setWords] = useState<ChineseWord[]>(CHINESE_WORDS);
  const [query, setQuery] = useState("");
  const [hskFilter, setHskFilter] = useState<HskFilterType>("all");
  const [selectedWord, setSelectedWord] = useState<ChineseWord>(CHINESE_WORDS[0]);
  const [aiLookupLoading, setAiLookupLoading] = useState(false);
  const [aiLookupError, setAiLookupError] = useState<string | null>(null);

  const filteredWords = words.filter((w) => {
    const matchesHsk =
      hskFilter === "all"
        ? true
        : hskFilter === "7-9"
        ? w.hsk >= 7
        : w.hsk === hskFilter;
    const q = query.trim().toLowerCase();
    if (!q) return matchesHsk;
    return (
      matchesHsk &&
      (w.hanzi.includes(q) ||
        w.pinyinPlain.toLowerCase().includes(q) ||
        w.pinyin.toLowerCase().includes(q) ||
        w.meaning.toLowerCase().includes(q))
    );
  });

  const handleAiLookup = async () => {
    const q = query.trim();
    if (!q) {
      setAiLookupError("Hãy nhập chữ Hán, Pinyin hoặc nghĩa tiếng Việt để tra bằng AI.");
      return;
    }
    setAiLookupLoading(true);
    setAiLookupError(null);

    try {
      const res = await fetch("/api/tieng-trung", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "lookup", query: q }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể tra từ bằng AI.");
      }

      const aiWord: ChineseWord = {
        ...data.word,
        id: `ai-${Date.now()}`,
        isAi: true,
        breakdown: Array.isArray(data.word?.breakdown) ? data.word.breakdown : [],
      };

      setWords((prev) => [aiWord, ...prev]);
      setSelectedWord(aiWord);
      setHskFilter("all");
    } catch (err: unknown) {
      setAiLookupError(err instanceof Error ? err.message : "Đã có lỗi xảy ra.");
    } finally {
      setAiLookupLoading(false);
    }
  };

  // --- Tab 2: Writing Practice (米字格) ---
  const [practiceChar, setPracticeChar] = useState<string>("你");
  const [showWatermark, setShowWatermark] = useState<boolean>(true);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);

  const clearCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, []);

  const getPointerPos = (
    e: React.PointerEvent<HTMLCanvasElement>,
    canvas: HTMLCanvasElement
  ) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    isDrawingRef.current = true;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getPointerPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#e11d48";
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPointerPos(e, canvas);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas && canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  };

  const jumpToWrite = (char: string) => {
    setPracticeChar(char);
    setActiveTab("write");
    setTimeout(clearCanvas, 50);
  };

  // --- Tab 3: Listening & Quick Quiz ---
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [totalAnswered, setTotalAnswered] = useState(0);

  const currentQuizWord = CHINESE_WORDS[quizIndex % CHINESE_WORDS.length];
  const quizOptions = (() => {
    const others: ChineseWord[] = [];
    for (let offset = 1; offset < CHINESE_WORDS.length && others.length < 3; offset++) {
      const candidate = CHINESE_WORDS[(quizIndex + offset * 3) % CHINESE_WORDS.length];
      if (candidate.id !== currentQuizWord.id && !others.some((o) => o.id === candidate.id)) {
        others.push(candidate);
      }
    }
    const combined = [currentQuizWord, ...others];
    const shift = quizIndex % combined.length;
    return [...combined.slice(shift), ...combined.slice(0, shift)];
  })();

  const handleSelectQuizOption = (optionId: string) => {
    if (selectedAnswer !== null) return;
    setSelectedAnswer(optionId);
    setTotalAnswered((prev) => prev + 1);
    if (optionId === currentQuizWord.id) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNextQuiz = () => {
    setQuizIndex((prev) => (prev + 1) % CHINESE_WORDS.length);
    setSelectedAnswer(null);
  };

  // --- Tab 4: HSK Mock Exam (60 phút) ---
  const [examLevel, setExamLevel] = useState<string>("4");
  const [examNumQuestions, setExamNumQuestions] = useState<number>(20);
  const [examQuestions, setExamQuestions] = useState<ExamQuestion[]>([]);
  const [examAnswers, setExamAnswers] = useState<Record<number, number>>({});
  const [examCurrentIdx, setExamCurrentIdx] = useState<number>(0);
  const [examStatus, setExamStatus] = useState<"setup" | "running" | "submitted">("setup");
  const [examTimeLeft, setExamTimeLeft] = useState<number>(EXAM_DURATION_SECONDS);
  const [examLoading, setExamLoading] = useState<boolean>(false);
  const [examError, setExamError] = useState<string | null>(null);

  useEffect(() => {
    if (examStatus !== "running") return;
    const timer = setInterval(() => {
      setExamTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          setExamStatus("submitted");
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [examStatus]);

  const handleStartExam = async () => {
    setExamLoading(true);
    setExamError(null);
    try {
      const res = await fetch("/api/tieng-trung", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "exam",
          hskLevel: examLevel,
          numQuestions: examNumQuestions,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể tạo đề thi HSK.");
      }
      if (!Array.isArray(data.questions) || data.questions.length === 0) {
        throw new Error("Đề thi trống, vui lòng thử lại.");
      }
      setExamQuestions(data.questions);
      setExamAnswers({});
      setExamCurrentIdx(0);
      setExamTimeLeft(EXAM_DURATION_SECONDS);
      setExamStatus("running");
    } catch (err: unknown) {
      setExamError(err instanceof Error ? err.message : "Đã có lỗi xảy ra.");
    } finally {
      setExamLoading(false);
    }
  };

  const examCorrectCount = examQuestions.reduce((acc, q, idx) => {
    return acc + (examAnswers[idx] === q.correctIndex ? 1 : 0);
  }, 0);

  // --- Tab 5: Pinyin Annotator & Reader ---
  const [annotatorInput, setAnnotatorInput] = useState(
    "今天天气很好，我每天早上喜欢喝一杯咖啡，然后去图书馆学习中文。"
  );
  const [annotatorTokens, setAnnotatorTokens] = useState<AnnotatedToken[]>([]);
  const [annotatorTranslation, setAnnotatorTranslation] = useState("");
  const [annotatorLoading, setAnnotatorLoading] = useState(false);
  const [annotatorError, setAnnotatorError] = useState<string | null>(null);
  const [showRubyPinyin, setShowRubyPinyin] = useState(true);
  const [selectedToken, setSelectedToken] = useState<AnnotatedToken | null>(null);

  const handleAnnotateText = async () => {
    const text = annotatorInput.trim();
    if (!text) {
      setAnnotatorError("Vui lòng nhập hoặc dán đoạn văn tiếng Trung.");
      return;
    }
    setAnnotatorLoading(true);
    setAnnotatorError(null);
    setSelectedToken(null);

    try {
      const res = await fetch("/api/tieng-trung", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "annotate", text }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể phân tích đoạn văn.");
      }
      setAnnotatorTokens(Array.isArray(data.result?.tokens) ? data.result.tokens : []);
      setAnnotatorTranslation(data.result?.translation || "");
    } catch (err: unknown) {
      setAnnotatorError(err instanceof Error ? err.message : "Đã có lỗi xảy ra.");
    } finally {
      setAnnotatorLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] text-slate-900 dark:text-slate-100 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200/60 dark:border-slate-800/60 bg-white/70 dark:bg-[#09090b]/70 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-slate-600 dark:text-slate-400"
              title="Quay lại trang chủ"
            >
              <ArrowLeft size={20} />
            </Link>
            <div>
              <h1 className="font-bold text-lg tracking-tight flex items-center gap-2">
                <span className="text-rose-500">中文</span> Học Tiếng Trung Tổng Hợp
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 hidden sm:block">
                Tra từ AI mọi cấp độ • Luyện viết ô Mễ • Luyện nghe • Luyện thi HSK 60 phút
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-semibold">
            <Sparkles size={13} /> HSK 1–9
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 pt-6 space-y-6">
        {/* Tabs Navigation */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 p-1.5 rounded-2xl bg-slate-200/60 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
          <button
            onClick={() => setActiveTab("lookup")}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold transition-all ${
              activeTab === "lookup"
                ? "bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <BookOpen size={17} />
            <span>Tra từ & AI</span>
          </button>
          <button
            onClick={() => setActiveTab("annotator")}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold transition-all ${
              activeTab === "annotator"
                ? "bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Languages size={17} />
            <span>Đọc & Pinyin</span>
          </button>
          <button
            onClick={() => setActiveTab("write")}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold transition-all ${
              activeTab === "write"
                ? "bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <PenTool size={17} />
            <span>Luyện viết</span>
          </button>
          <button
            onClick={() => setActiveTab("quiz")}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold transition-all ${
              activeTab === "quiz"
                ? "bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <Headphones size={17} />
            <span>Nghe & Quiz</span>
          </button>
          <button
            onClick={() => setActiveTab("exam")}
            className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-sm font-semibold transition-all ${
              activeTab === "exam"
                ? "bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-sm"
                : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white"
            }`}
          >
            <GraduationCap size={17} />
            <span>Luyện thi 60p</span>
          </button>
        </div>

        {/* TAB 1: LOOKUP & BREAKDOWN + AI */}
        {activeTab === "lookup" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left: Search & Word List */}
            <div className="lg:col-span-5 space-y-3">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Search
                    size={18}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      if (aiLookupError) setAiLookupError(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && filteredWords.length === 0) {
                        handleAiLookup();
                      }
                    }}
                    placeholder="Tìm chữ Hán, Pinyin hoặc nghĩa..."
                    className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                  />
                </div>
                <button
                  onClick={handleAiLookup}
                  disabled={aiLookupLoading}
                  className="px-3.5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors shadow-sm"
                  title="Dùng AI tra mọi từ vựng & mọi cấp độ HSK 1-9"
                >
                  {aiLookupLoading ? (
                    <Loader2 size={15} className="animate-spin" />
                  ) : (
                    <Sparkles size={15} />
                  )}
                  <span>Tra AI</span>
                </button>
              </div>

              {aiLookupError && (
                <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-xs text-rose-600 dark:text-rose-400 flex items-center gap-2">
                  <AlertCircle size={15} className="shrink-0" />
                  <span>{aiLookupError}</span>
                </div>
              )}

              <div className="flex items-center gap-1.5 flex-wrap">
                {(["all", 1, 2, 3, 4, 5, 6, "7-9"] as const).map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setHskFilter(lvl)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${
                      hskFilter === lvl
                        ? "bg-rose-500 text-white"
                        : "bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300"
                    }`}
                  >
                    {lvl === "all" ? "Tất cả" : `HSK ${lvl}`}
                  </button>
                ))}
              </div>

              <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
                {filteredWords.length === 0 ? (
                  <div className="p-6 text-center space-y-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800">
                    <p className="text-sm text-slate-500">
                      Không có trong danh sách mẫu.
                    </p>
                    <button
                      onClick={handleAiLookup}
                      disabled={aiLookupLoading}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold transition-colors"
                    >
                      {aiLookupLoading ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Sparkles size={14} />
                      )}
                      Dùng AI tra &ldquo;{query}&rdquo; ở mọi cấp độ
                    </button>
                  </div>
                ) : (
                  filteredWords.map((word) => (
                    <button
                      key={word.id}
                      onClick={() => setSelectedWord(word)}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-center justify-between ${
                        selectedWord.id === word.id
                          ? "bg-rose-50/70 dark:bg-rose-500/10 border-rose-300 dark:border-rose-500/40"
                          : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700"
                      }`}
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xl font-bold">{word.hanzi}</span>
                          <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                            {word.pinyin}
                          </span>
                          {word.isAi && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-600 dark:text-amber-400">
                              AI
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          {word.meaning}
                        </p>
                      </div>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 shrink-0">
                        HSK {word.hsk}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Right: Word Detail & Hanzi Breakdown */}
            <div className="lg:col-span-7 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-4xl font-extrabold tracking-wide">
                      {selectedWord.hanzi}
                    </h2>
                    <button
                      onClick={() => speakChinese(selectedWord.hanzi)}
                      className="p-2.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 transition-colors"
                      title="Nghe phát âm"
                    >
                      <Volume2 size={20} />
                    </button>
                  </div>
                  <p className="text-lg font-semibold text-rose-600 dark:text-rose-400 mt-1">
                    {selectedWord.pinyin}
                  </p>
                  <p className="text-base text-slate-700 dark:text-slate-300 mt-1 font-medium">
                    {selectedWord.meaning}
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-bold">
                  HSK {selectedWord.hsk}
                </span>
              </div>

              {/* Example */}
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/50 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Ví dụ minh họa
                  </span>
                  <button
                    onClick={() => speakChinese(selectedWord.example)}
                    className="text-xs flex items-center gap-1 text-rose-600 dark:text-rose-400 hover:underline font-medium"
                  >
                    <Volume2 size={14} /> Nghe câu
                  </button>
                </div>
                <p className="text-base font-semibold">{selectedWord.example}</p>
                <p className="text-xs text-rose-600 dark:text-rose-400">
                  {selectedWord.examplePinyin}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {selectedWord.exampleMeaning}
                </p>
              </div>

              {/* Character Breakdown */}
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-200">
                  Phân tích bộ thủ & cấu tạo chữ Hán
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedWord.breakdown.map((b, idx) => (
                    <div
                      key={`${b.char}-${idx}`}
                      className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-2xl font-bold">{b.char}</span>
                          <span className="text-xs px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                            {b.strokes} nét
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          Bộ thủ:{" "}
                          <strong className="text-slate-900 dark:text-white">
                            {b.radical}
                          </strong>{" "}
                          ({b.radicalMeaning})
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Cấu tạo: {b.components}
                        </p>
                      </div>
                      <button
                        onClick={() => jumpToWrite(b.char)}
                        className="px-2.5 py-1.5 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 text-xs font-semibold shrink-0"
                      >
                        Tập viết
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: WRITING PRACTICE (米字格) */}
        {activeTab === "write" && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
            <div className="md:col-span-6 flex flex-col items-center space-y-4">
              <div className="relative w-72 h-72 sm:w-80 sm:h-80 rounded-2xl border-2 border-rose-400/60 bg-rose-50/20 dark:bg-slate-950 overflow-hidden shadow-inner">
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none text-rose-300/60 dark:text-rose-500/20"
                  viewBox="0 0 100 100"
                >
                  <line x1="50" y1="0" x2="50" y2="100" stroke="currentColor" strokeWidth="0.6" strokeDasharray="2 2" />
                  <line x1="0" y1="50" x2="100" y2="50" stroke="currentColor" strokeWidth="0.6" strokeDasharray="2 2" />
                  <line x1="0" y1="0" x2="100" y2="100" stroke="currentColor" strokeWidth="0.5" strokeDasharray="2 2" />
                  <line x1="100" y1="0" x2="0" y2="100" stroke="currentColor" strokeWidth="0.5" strokeDasharray="2 2" />
                </svg>

                {showWatermark && (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
                    <span className="text-[190px] leading-none font-serif text-slate-300/50 dark:text-slate-700/40">
                      {practiceChar}
                    </span>
                  </div>
                )}

                <canvas
                  ref={canvasRef}
                  width={320}
                  height={320}
                  onPointerDown={handlePointerDown}
                  onPointerMove={handlePointerMove}
                  onPointerUp={handlePointerUp}
                  onPointerCancel={handlePointerUp}
                  className="relative z-10 w-full h-full touch-none cursor-crosshair"
                />
              </div>

              <div className="flex items-center gap-3">
                <button
                  onClick={clearCanvas}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-sm font-semibold transition-colors"
                >
                  <RotateCcw size={16} /> Xóa nét
                </button>
                <button
                  onClick={() => setShowWatermark((prev) => !prev)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-sm font-semibold transition-colors"
                >
                  {showWatermark ? <EyeOff size={16} /> : <Eye size={16} />}
                  {showWatermark ? "Ẩn chữ mẫu" : "Hiện chữ mẫu"}
                </button>
                <button
                  onClick={() => speakChinese(practiceChar)}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 text-sm font-semibold transition-colors"
                >
                  <Volume2 size={16} /> Đọc
                </button>
              </div>
            </div>

            <div className="md:col-span-6 space-y-5">
              <div>
                <h2 className="text-xl font-bold">Luyện viết chữ Hán trong ô Mễ</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Dùng chuột hoặc ngón tay để tô theo chữ mẫu. Chọn nhanh chữ bên dưới hoặc nhập chữ bất kỳ:
                </p>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={1}
                  value={practiceChar}
                  onChange={(e) => {
                    if (e.target.value) {
                      setPracticeChar(e.target.value);
                      clearCanvas();
                    }
                  }}
                  className="w-16 h-12 text-center text-2xl font-bold rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                />
                <span className="text-xs text-slate-500">
                  Nhập 1 chữ Hán tùy ý để luyện viết
                </span>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
                  Chữ mẫu phổ biến
                </p>
                <div className="flex flex-wrap gap-2">
                  {["你", "好", "学", "习", "中", "国", "朋", "友", "坚", "持", "效", "率"].map(
                    (ch) => (
                      <button
                        key={ch}
                        onClick={() => {
                          setPracticeChar(ch);
                          clearCanvas();
                        }}
                        className={`w-11 h-11 rounded-xl text-lg font-bold border transition-all ${
                          practiceChar === ch
                            ? "bg-rose-500 text-white border-rose-500 shadow-sm"
                            : "bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-rose-400"
                        }`}
                      >
                        {ch}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: LISTENING & QUICK QUIZ */}
        {activeTab === "quiz" && (
          <div className="max-w-2xl mx-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold">Luyện nghe & Trắc nghiệm nhanh</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Bấm nút nghe phát âm và chọn đáp án đúng
                </p>
              </div>
              <div className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-bold">
                Điểm: <span className="text-rose-600 dark:text-rose-400">{score}</span> / {totalAnswered}
              </div>
            </div>

            <div className="py-8 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex flex-col items-center justify-center space-y-3">
              <button
                onClick={() => speakChinese(currentQuizWord.hanzi, 0.8)}
                className="w-20 h-20 rounded-full bg-rose-500 hover:bg-rose-600 text-white flex items-center justify-center shadow-lg shadow-rose-500/30 transition-transform active:scale-95"
                title="Nghe phát âm"
              >
                <Volume2 size={34} />
              </button>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Bấm vào biểu tượng loa để nghe từ vựng
              </p>
              {selectedAnswer !== null && (
                <div className="text-center pt-2">
                  <span className="text-2xl font-bold">{currentQuizWord.hanzi}</span>
                  <span className="ml-2 text-sm font-semibold text-rose-500">
                    ({currentQuizWord.pinyin})
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {quizOptions.map((opt) => {
                const isSelected = selectedAnswer === opt.id;
                const isCorrect = opt.id === currentQuizWord.id;
                let btnStyle =
                  "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-rose-400";

                if (selectedAnswer !== null) {
                  if (isCorrect) {
                    btnStyle =
                      "bg-emerald-50 dark:bg-emerald-500/10 border-emerald-500 text-emerald-700 dark:text-emerald-300";
                  } else if (isSelected) {
                    btnStyle =
                      "bg-rose-50 dark:bg-rose-500/10 border-rose-500 text-rose-700 dark:text-rose-300";
                  } else {
                    btnStyle = "opacity-50 border-slate-200 dark:border-slate-800";
                  }
                }

                return (
                  <button
                    key={opt.id}
                    onClick={() => handleSelectQuizOption(opt.id)}
                    disabled={selectedAnswer !== null}
                    className={`p-4 rounded-2xl border text-left transition-all flex items-center justify-between ${btnStyle}`}
                  >
                    <div>
                      <p className="font-bold text-base">{opt.meaning}</p>
                      {selectedAnswer !== null && (
                        <p className="text-xs opacity-80 mt-0.5">
                          {opt.hanzi} • {opt.pinyin}
                        </p>
                      )}
                    </div>
                    {selectedAnswer !== null && isCorrect && (
                      <CheckCircle2 size={20} className="text-emerald-500 shrink-0" />
                    )}
                    {selectedAnswer !== null && isSelected && !isCorrect && (
                      <XCircle size={20} className="text-rose-500 shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>

            {selectedAnswer !== null && (
              <div className="flex justify-end">
                <button
                  onClick={handleNextQuiz}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-sm font-semibold transition-colors"
                >
                  <RefreshCw size={16} /> Câu tiếp theo
                </button>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: PINYIN ANNOTATOR & READER */}
        {activeTab === "annotator" && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">Chuyển đổi Pinyin ↔ Chữ Hán & Đọc văn bản</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Dán đoạn văn tiếng Trung (hoặc Pinyin) để gắn Pinyin phía trên từng chữ và bấm vào từ để xem nghĩa nhanh.
                </p>
              </div>
              <button
                onClick={() => setShowRubyPinyin((prev) => !prev)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold transition-colors"
              >
                {showRubyPinyin ? <EyeOff size={15} /> : <Eye size={15} />}
                {showRubyPinyin ? "Ẩn Pinyin" : "Hiện Pinyin"}
              </button>
            </div>

            <div className="space-y-3">
              <textarea
                rows={3}
                value={annotatorInput}
                onChange={(e) => setAnnotatorInput(e.target.value)}
                placeholder="Dán đoạn văn tiếng Trung hoặc Pinyin vào đây (tối đa 1500 ký tự)..."
                className="w-full p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
              />
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-slate-400">
                  {annotatorInput.length} / 1500 ký tự
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => speakChinese(annotatorInput)}
                    disabled={!annotatorInput.trim()}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Volume2 size={15} /> Nghe đoạn văn
                  </button>
                  <button
                    onClick={handleAnnotateText}
                    disabled={annotatorLoading}
                    className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shadow-sm"
                  >
                    {annotatorLoading ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Sparkles size={15} />
                    )}
                    Gắn Pinyin & Dịch
                  </button>
                </div>
              </div>
            </div>

            {annotatorError && (
              <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-sm text-rose-600 dark:text-rose-400 flex items-center gap-2">
                <AlertCircle size={16} className="shrink-0" />
                <span>{annotatorError}</span>
              </div>
            )}

            {annotatorTokens.length > 0 && (
              <div className="space-y-5 pt-2">
                {/* Ruby Text Display */}
                <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 leading-[2.8] text-2xl flex flex-wrap items-end gap-x-2 gap-y-3">
                  {annotatorTokens.map((tok, idx) => {
                    if (!tok.pinyin) {
                      return (
                        <span key={idx} className="text-slate-500 select-none">
                          {tok.hanzi}
                        </span>
                      );
                    }
                    const isSelected =
                      selectedToken?.hanzi === tok.hanzi &&
                      selectedToken?.pinyin === tok.pinyin;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          setSelectedToken(tok);
                          speakChinese(tok.hanzi);
                        }}
                        className={`px-1.5 py-0.5 rounded-xl transition-all cursor-pointer ${
                          isSelected
                            ? "bg-rose-500/15 ring-2 ring-rose-500/50 text-rose-600 dark:text-rose-400"
                            : "hover:bg-slate-200/70 dark:hover:bg-slate-800"
                        }`}
                      >
                        <ruby className="ruby-position-over">
                          <span className="font-medium">{tok.hanzi}</span>
                          {showRubyPinyin && (
                            <rt className="text-xs font-sans font-medium text-rose-600 dark:text-rose-400 tracking-normal pb-0.5">
                              {tok.pinyin}
                            </rt>
                          )}
                        </ruby>
                      </button>
                    );
                  })}
                </div>

                {/* Quick Meaning Popup Card */}
                {selectedToken && (
                  <div className="p-4 rounded-2xl bg-rose-50/70 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2.5">
                        <span className="text-2xl font-bold">{selectedToken.hanzi}</span>
                        <span className="text-sm font-semibold text-rose-600 dark:text-rose-400">
                          {selectedToken.pinyin}
                        </span>
                        {selectedToken.hsk > 0 && (
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-white/80 dark:bg-slate-900 text-slate-600 dark:text-slate-300">
                            HSK {selectedToken.hsk}
                          </span>
                        )}
                      </div>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        Nghĩa: {selectedToken.meaning}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => speakChinese(selectedToken.hanzi)}
                        className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold flex items-center gap-1.5 hover:border-rose-400"
                      >
                        <Volume2 size={14} /> Đọc
                      </button>
                      <button
                        onClick={() => jumpToWrite(selectedToken.hanzi.charAt(0))}
                        className="px-3 py-1.5 rounded-xl bg-rose-500 text-white text-xs font-semibold hover:bg-rose-600"
                      >
                        Tập viết chữ đầu
                      </button>
                    </div>
                  </div>
                )}

                {/* Full Translation */}
                {annotatorTranslation && (
                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/50 space-y-1">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Dịch nghĩa cả đoạn
                    </span>
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                      {annotatorTranslation}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: HSK MOCK EXAM (60 PHÚT) */}
        {activeTab === "exam" && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
            {examStatus === "setup" && (
              <div className="max-w-xl mx-auto space-y-6">
                <div className="text-center space-y-2">
                  <div className="w-12 h-12 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
                    <GraduationCap size={26} />
                  </div>
                  <h2 className="text-2xl font-bold">Luyện thi HSK Trắc nghiệm</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400">
                    AI tự động tạo đề thi thử gồm Từ vựng, Ngữ pháp & Đọc hiểu theo đúng cấp độ bạn chọn. Thời lượng làm bài: <strong>60 phút</strong>.
                  </p>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Chọn cấp độ HSK
                    </label>
                    <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                      {["1", "2", "3", "4", "5", "6", "7-9"].map((lvl) => (
                        <button
                          key={lvl}
                          onClick={() => setExamLevel(lvl)}
                          className={`py-2.5 rounded-xl text-xs font-bold border transition-all ${
                            examLevel === lvl
                              ? "bg-rose-500 text-white border-rose-500 shadow-sm"
                              : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-rose-400"
                          }`}
                        >
                          HSK {lvl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Số lượng câu hỏi
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[15, 20, 30].map((num) => (
                        <button
                          key={num}
                          onClick={() => setExamNumQuestions(num)}
                          className={`py-2.5 rounded-xl text-sm font-bold border transition-all ${
                            examNumQuestions === num
                              ? "bg-rose-500 text-white border-rose-500 shadow-sm"
                              : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-rose-400"
                          }`}
                        >
                          {num} câu
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300 font-medium">
                      <Clock size={17} className="text-rose-500" /> Thời lượng bài thi
                    </span>
                    <span className="font-bold text-rose-600 dark:text-rose-400">
                      60 phút (60:00)
                    </span>
                  </div>
                </div>

                {examError && (
                  <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 text-sm text-rose-600 dark:text-rose-400 flex items-center gap-2">
                    <AlertCircle size={16} className="shrink-0" />
                    <span>{examError}</span>
                  </div>
                )}

                <button
                  onClick={handleStartExam}
                  disabled={examLoading}
                  className="w-full py-3.5 rounded-2xl bg-rose-500 hover:bg-rose-600 disabled:opacity-60 text-white font-bold text-sm flex items-center justify-center gap-2 transition-colors shadow-lg shadow-rose-500/20"
                >
                  {examLoading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Đang tạo đề thi HSK {examLevel}...
                    </>
                  ) : (
                    <>
                      <Sparkles size={18} />
                      Bắt đầu làm bài thi HSK {examLevel} (60 phút)
                    </>
                  )}
                </button>
              </div>
            )}

            {examStatus === "running" && examQuestions.length > 0 && (
              <div className="space-y-6">
                {/* Top bar: Timer & Submit */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400 text-xs font-bold">
                      HSK {examLevel}
                    </span>
                    <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                      Câu {examCurrentIdx + 1} / {examQuestions.length}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <div
                      className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl font-mono text-sm font-bold ${
                        examTimeLeft < 300
                          ? "bg-rose-500 text-white animate-pulse"
                          : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                      }`}
                    >
                      <Clock size={15} />
                      {formatTimer(examTimeLeft)}
                    </div>
                    <button
                      onClick={() => setExamStatus("submitted")}
                      className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition-colors"
                    >
                      Nộp bài
                    </button>
                  </div>
                </div>

                {/* Question Navigator */}
                <div className="flex flex-wrap gap-1.5">
                  {examQuestions.map((_, idx) => {
                    const isAnswered = examAnswers[idx] !== undefined;
                    const isCurrent = idx === examCurrentIdx;
                    return (
                      <button
                        key={idx}
                        onClick={() => setExamCurrentIdx(idx)}
                        className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                          isCurrent
                            ? "bg-rose-500 text-white ring-2 ring-rose-500/30"
                            : isAnswered
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-500 hover:bg-slate-200"
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                {/* Active Question */}
                {(() => {
                  const q = examQuestions[examCurrentIdx];
                  return (
                    <div className="space-y-4 pt-2">
                      {q.section && (
                        <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-500">
                          {q.section}
                        </span>
                      )}

                      <div className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 space-y-3">
                        <p className="text-base sm:text-lg font-semibold leading-relaxed">
                          {q.question}
                        </p>
                        {q.questionHanzi && (
                          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200/60 dark:border-slate-800/60">
                            <p className="text-base font-medium text-slate-700 dark:text-slate-200">
                              {q.questionHanzi}
                            </p>
                            <button
                              onClick={() => speakChinese(q.questionHanzi || "")}
                              className="p-2 rounded-lg bg-rose-500/10 text-rose-500 hover:bg-rose-500/20 shrink-0"
                              title="Nghe đoạn tiếng Trung"
                            >
                              <Volume2 size={16} />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {q.options.map((opt, optIdx) => {
                          const selected = examAnswers[examCurrentIdx] === optIdx;
                          return (
                            <button
                              key={optIdx}
                              onClick={() =>
                                setExamAnswers((prev) => ({
                                  ...prev,
                                  [examCurrentIdx]: optIdx,
                                }))
                              }
                              className={`p-4 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                                selected
                                  ? "bg-rose-50 dark:bg-rose-500/10 border-rose-500 text-rose-700 dark:text-rose-300 font-semibold"
                                  : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-rose-400"
                              }`}
                            >
                              <span
                                className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                                  selected
                                    ? "bg-rose-500 text-white"
                                    : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                                }`}
                              >
                                {String.fromCharCode(65 + optIdx)}
                              </span>
                              <span className="text-sm">{opt}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="flex items-center justify-between pt-2">
                        <button
                          onClick={() => setExamCurrentIdx((prev) => Math.max(0, prev - 1))}
                          disabled={examCurrentIdx === 0}
                          className="px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 disabled:opacity-40 text-sm font-semibold"
                        >
                          Câu trước
                        </button>
                        <button
                          onClick={() =>
                            setExamCurrentIdx((prev) =>
                              Math.min(examQuestions.length - 1, prev + 1)
                            )
                          }
                          disabled={examCurrentIdx === examQuestions.length - 1}
                          className="px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 disabled:opacity-40 text-white text-sm font-semibold"
                        >
                          Câu tiếp
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            )}

            {examStatus === "submitted" && (
              <div className="space-y-6">
                <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      Kết quả bài thi HSK {examLevel}
                    </p>
                    <h3 className="text-3xl font-extrabold mt-1">
                      <span className="text-rose-500">{examCorrectCount}</span> /{" "}
                      {examQuestions.length} câu đúng
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Thời gian đã sử dụng: {formatTimer(EXAM_DURATION_SECONDS - examTimeLeft)} / 60:00
                    </p>
                  </div>

                  <button
                    onClick={() => setExamStatus("setup")}
                    className="px-5 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-sm font-semibold flex items-center gap-2"
                  >
                    <RefreshCw size={16} /> Làm đề mới
                  </button>
                </div>

                <div className="space-y-4">
                  <h4 className="font-bold text-sm text-slate-600 dark:text-slate-300">
                    Chi tiết đáp án & giải thích
                  </h4>
                  {examQuestions.map((q, idx) => {
                    const userAns = examAnswers[idx];
                    const isCorrect = userAns === q.correctIndex;
                    return (
                      <div
                        key={idx}
                        className={`p-4 rounded-2xl border space-y-2 ${
                          isCorrect
                            ? "border-emerald-500/30 bg-emerald-50/40 dark:bg-emerald-500/5"
                            : "border-rose-500/30 bg-rose-50/40 dark:bg-rose-500/5"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold">
                            Câu {idx + 1}: {q.question}
                          </p>
                          {isCorrect ? (
                            <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
                          ) : (
                            <XCircle size={18} className="text-rose-500 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs">
                          Đáp án đúng:{" "}
                          <strong className="text-emerald-600 dark:text-emerald-400">
                            {String.fromCharCode(65 + q.correctIndex)}. {q.options[q.correctIndex]}
                          </strong>
                          {userAns !== undefined && userAns !== q.correctIndex && (
                            <span className="ml-3 text-rose-500">
                              (Bạn chọn: {String.fromCharCode(65 + userAns)}. {q.options[userAns]})
                            </span>
                          )}
                          {userAns === undefined && (
                            <span className="ml-3 text-slate-400">(Chưa trả lời)</span>
                          )}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400">
                          {q.explanation}
                        </p>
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
