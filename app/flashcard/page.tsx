"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Layers,
  RefreshCw,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Shuffle,
  CheckCircle2,
  List,
  CreditCard,
  Download,
  Trash2,
  Sparkles,
  Check,
  Copy,
} from "lucide-react";

type Flashcard = {
  id: string;
  front: string;
  back: string;
  mastered?: boolean;
};

type CardStyle = "qa" | "vocab" | "concept";
type ViewMode = "study" | "list";

const SAMPLE_PROMPTS = [
  {
    label: "Từ vựng Tiếng Anh",
    style: "vocab" as CardStyle,
    text: "Ubiquitous: có mặt ở khắp nơi. Ephemeral: ngắn ngủi, chóng tàn. Pragmatic: thực tế, thực dụng. Resilient: kiên cường, mau hồi phục. Ambiguous: mơ hồ, không rõ ràng. Meticulous: tỉ mỉ, cẩn thận.",
  },
  {
    label: "Sinh học tế bào",
    style: "concept" as CardStyle,
    text: "Ti thể (Mitochondria) là nhà máy năng lượng của tế bào, thực hiện hô hấp tế bào để tạo ra ATP. Lục lạp (Chloroplast) có ở thực vật, chứa chất diệp lục giúp quang hợp. Ribosome là nơi tổng hợp protein. Nhân tế bào chứa vật chất di truyền ADN và điều khiển mọi hoạt động sống của tế bào.",
  },
  {
    label: "Lịch sử Việt Nam",
    style: "qa" as CardStyle,
    text: "Chiến thắng Điện Biên Phủ diễn ra từ ngày 13/3 đến 7/5/1954, do Đại tướng Võ Nguyên Giáp làm Tổng chỉ huy. Chiến thắng này đã giáng đòn quyết định vào ý chí xâm lược của thực dân Pháp, buộc Pháp phải ký Hiệp định Giơ-ne-vơ năm 1954, chấm dứt chiến tranh ở Đông Dương.",
  },
];

export default function FlashcardGenerator() {
  const [text, setText] = useState("");
  const [count, setCount] = useState<number>(10);
  const [style, setStyle] = useState<CardStyle>("qa");
  const [cards, setCards] = useState<Flashcard[] | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("study");
  const [onlyUnmastered, setOnlyUnmastered] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const activeCards = useMemo(() => {
    if (!cards) return [];
    if (!onlyUnmastered) return cards;
    return cards.filter((c) => !c.mastered);
  }, [cards, onlyUnmastered]);

  const masteredCount = useMemo(() => {
    if (!cards) return 0;
    return cards.filter((c) => c.mastered).length;
  }, [cards]);

  // Giữ currentIndex hợp lệ khi lọc thẻ chưa thuộc
  useEffect(() => {
    if (activeCards.length > 0 && currentIndex >= activeCards.length) {
      setCurrentIndex(0);
      setIsFlipped(false);
    }
  }, [activeCards.length, currentIndex]);

  const handleGenerate = useCallback(async () => {
    if (!text.trim() || isLoading) return;
    setIsLoading(true);
    setError("");
    setCards(null);
    setCurrentIndex(0);
    setIsFlipped(false);
    setOnlyUnmastered(false);

    try {
      const res = await fetch("/api/flashcard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, count, style }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Lỗi xử lý");

      const formatted: Flashcard[] = (data.cards || []).map(
        (c: { front: string; back: string }, idx: number) => ({
          id: `${Date.now()}-${idx}`,
          front: c.front,
          back: c.back,
          mastered: false,
        })
      );
      setCards(formatted);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi xử lý");
    } finally {
      setIsLoading(false);
    }
  }, [text, count, style, isLoading]);

  const nextCard = useCallback(() => {
    if (activeCards.length === 0) return;
    setIsFlipped(false);
    setTimeout(() => setCurrentIndex((prev) => (prev + 1) % activeCards.length), 120);
  }, [activeCards.length]);

  const prevCard = useCallback(() => {
    if (activeCards.length === 0) return;
    setIsFlipped(false);
    setTimeout(() => setCurrentIndex((prev) => (prev - 1 + activeCards.length) % activeCards.length), 120);
  }, [activeCards.length]);

  // Phím tắt học nhanh (Space lật thẻ, mũi tên trái/phải chuyển thẻ)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === "TEXTAREA" || target.tagName === "INPUT") return;
      if (viewMode !== "study" || activeCards.length === 0) return;

      if (e.code === "Space") {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        nextCard();
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        prevCard();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [viewMode, activeCards.length, nextCard, prevCard]);

  const toggleMastered = (id: string) => {
    setCards((prev) =>
      prev ? prev.map((c) => (c.id === id ? { ...c, mastered: !c.mastered } : c)) : null
    );
  };

  const shuffleCards = () => {
    if (!cards) return;
    const copy = [...cards];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setCards(copy);
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  const deleteCard = (id: string) => {
    setCards((prev) => (prev ? prev.filter((c) => c.id !== id) : null));
  };

  const updateCard = (id: string, field: "front" | "back", value: string) => {
    setCards((prev) =>
      prev ? prev.map((c) => (c.id === id ? { ...c, [field]: value } : c)) : null
    );
  };

  const handleExportCSV = () => {
    if (!cards || cards.length === 0) return;
    const escapeCSV = (str: string) => `"${str.replace(/"/g, '""')}"`;
    const csvContent =
      "\uFEFF" +
      ["Front,Back", ...cards.map((c) => `${escapeCSV(c.front)},${escapeCSV(c.back)}`)].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "flashcards.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyAll = async () => {
    if (!cards || cards.length === 0) return;
    const formatted = cards.map((c, i) => `${i + 1}. ${c.front}\n-> ${c.back}`).join("\n\n");
    await navigator.clipboard.writeText(formatted);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const currentCard = activeCards[currentIndex];

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans flex flex-col h-screen">
      <header className="sticky top-0 z-40 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl shrink-0">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
              <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
            </Link>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layers size={18} className="text-indigo-500" /> Tạo Flashcard Ôn tập
            </h1>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 px-3 py-1.5 rounded-full">
            <Sparkles size={13} className="text-indigo-500" /> Phím tắt: Space để lật • ← → để chuyển thẻ
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-6 flex flex-col lg:flex-row gap-6 overflow-hidden">
        {/* CỘT TRÁI: NHẬP LIỆU */}
        <div className="w-full lg:w-[380px] xl:w-[400px] flex flex-col gap-4 shrink-0 h-full overflow-hidden">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col flex-1">
            <div className="px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center">
              <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Nội dung cần học</span>
              {text && (
                <button
                  onClick={() => setText("")}
                  title="Xóa văn bản"
                  className="p-1 text-slate-400 hover:text-rose-500 transition rounded-lg"
                >
                  <Trash2 size={14} />
                </button>
              )}
            </div>

            {/* Mẫu gợi ý nhanh */}
            <div className="px-4 pt-3 pb-2 flex flex-wrap gap-1.5 border-b border-slate-100/70 dark:border-slate-800/70">
              <span className="text-[11px] font-medium text-slate-400 self-center mr-1">Thử mẫu:</span>
              {SAMPLE_PROMPTS.map((sample) => (
                <button
                  key={sample.label}
                  onClick={() => {
                    setText(sample.text);
                    setStyle(sample.style);
                  }}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition font-medium"
                >
                  {sample.label}
                </button>
              ))}
            </div>

            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                  e.preventDefault();
                  handleGenerate();
                }
              }}
              placeholder="Dán bài giảng, ghi chú, hoặc danh sách từ vựng vào đây... (Ctrl+Enter để tạo nhanh)"
              className="flex-1 w-full p-5 resize-none focus:outline-none bg-transparent dark:text-white text-slate-800 text-sm leading-relaxed"
            />

            {/* Tùy chọn số lượng & kiểu thẻ */}
            <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3 bg-slate-50/30 dark:bg-slate-900/30">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Kiểu thẻ:</span>
                <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
                  {(
                    [
                      { id: "qa", label: "Hỏi - Đáp" },
                      { id: "vocab", label: "Từ vựng" },
                      { id: "concept", label: "Khái niệm" },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setStyle(opt.id)}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition ${
                        style === opt.id
                          ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs"
                          : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Số lượng thẻ:</span>
                <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
                  {[5, 10, 15, 20].map((num) => (
                    <button
                      key={num}
                      onClick={() => setCount(num)}
                      className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition ${
                        count === num
                          ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs"
                          : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                      }`}
                    >
                      {num}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleGenerate}
                disabled={isLoading || !text.trim()}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20"
              >
                {isLoading ? (
                  <>
                    <RefreshCw size={18} className="animate-spin" /> Đang tạo thẻ...
                  </>
                ) : (
                  <>
                    <Layers size={18} /> Tạo bộ Flashcard
                  </>
                )}
              </button>

              {error && (
                <p className="text-rose-500 text-xs flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/30 p-2.5 rounded-xl">
                  <AlertCircle size={14} className="shrink-0" /> {error}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: GIAO DIỆN LẬT THẺ / DANH SÁCH */}
        <div className="flex-1 flex flex-col bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden min-h-125">
          {!cards ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-6 text-center">
              <Layers size={64} className="mb-4 opacity-20" />
              <p className="text-lg font-medium text-slate-600 dark:text-slate-300">Chưa có Flashcard</p>
              <p className="text-sm mt-2 max-w-sm">
                Nhập nội dung hoặc chọn mẫu gợi ý bên trái, sau đó bấm &quot;Tạo bộ Flashcard&quot; để AI thiết kế thẻ ghi nhớ cho bạn.
              </p>
            </div>
          ) : (
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              {/* Thanh công cụ phía trên */}
              <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="flex bg-slate-200/70 dark:bg-slate-800 p-0.5 rounded-xl">
                    <button
                      onClick={() => setViewMode("study")}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 transition ${
                        viewMode === "study"
                          ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs"
                          : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                      }`}
                    >
                      <CreditCard size={14} /> Lật thẻ
                    </button>
                    <button
                      onClick={() => setViewMode("list")}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg flex items-center gap-1.5 transition ${
                        viewMode === "list"
                          ? "bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-300 shadow-xs"
                          : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                      }`}
                    >
                      <List size={14} /> Danh sách ({cards.length})
                    </button>
                  </div>

                  <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 px-2.5 py-1 rounded-full">
                    Đã thuộc: {masteredCount}/{cards.length}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    onClick={() => setOnlyUnmastered(!onlyUnmastered)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                      onlyUnmastered
                        ? "bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                    }`}
                  >
                    {onlyUnmastered ? "Đang lọc: Chưa thuộc" : "Lọc chưa thuộc"}
                  </button>

                  <button
                    onClick={shuffleCards}
                    title="Xáo trộn thẻ"
                    className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition"
                  >
                    <Shuffle size={16} />
                  </button>

                  <button
                    onClick={handleCopyAll}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition flex items-center gap-1"
                  >
                    {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                    {copied ? "Đã chép" : "Copy"}
                  </button>

                  <button
                    onClick={handleExportCSV}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-100 dark:hover:bg-indigo-900/50 transition flex items-center gap-1"
                  >
                    <Download size={14} /> CSV (Anki)
                  </button>
                </div>
              </div>

              {/* Nội dung chính */}
              {viewMode === "study" ? (
                activeCards.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
                    <CheckCircle2 size={56} className="text-emerald-500 mb-3" />
                    <p className="text-lg font-bold text-slate-800 dark:text-white">
                      Bạn đã thuộc hết tất cả thẻ!
                    </p>
                    <button
                      onClick={() => setOnlyUnmastered(false)}
                      className="mt-4 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-500 transition"
                    >
                      Xem lại toàn bộ bộ thẻ
                    </button>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col items-center justify-center p-6 md:p-10">
                    {/* Tiến độ */}
                    <div className="w-full max-w-xl mb-5 flex items-center justify-between text-xs font-semibold text-slate-500">
                      <span>
                        Thẻ {currentIndex + 1} / {activeCards.length}
                      </span>
                      <button
                        onClick={() => {
                          setCurrentIndex(0);
                          setIsFlipped(false);
                        }}
                        className="flex items-center gap-1 hover:text-indigo-600 transition"
                      >
                        <RotateCcw size={13} /> Về thẻ đầu
                      </button>
                    </div>

                    {/* Thẻ lật */}
                    <div
                      onClick={() => setIsFlipped(!isFlipped)}
                      className="w-full max-w-xl h-72 md:h-80 cursor-pointer select-none"
                    >
                      <div
                        className={`w-full h-full rounded-3xl p-8 flex flex-col items-center justify-center text-center transition-all duration-300 border-2 shadow-xl ${
                          isFlipped
                            ? "bg-indigo-600 text-white border-indigo-500 shadow-indigo-500/20"
                            : "bg-slate-50 dark:bg-slate-800/80 text-slate-800 dark:text-white border-slate-200 dark:border-slate-700"
                        }`}
                      >
                        <span
                          className={`text-[11px] font-bold uppercase tracking-wider mb-4 px-3 py-1 rounded-full ${
                            isFlipped
                              ? "bg-white/20 text-white"
                              : "bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300"
                          }`}
                        >
                          {isFlipped ? "Mặt sau (Đáp án)" : "Mặt trước (Câu hỏi)"}
                        </span>
                        <p className="text-lg md:text-xl font-semibold leading-relaxed overflow-y-auto max-h-48">
                          {isFlipped ? currentCard.back : currentCard.front}
                        </p>
                        <span
                          className={`text-xs mt-5 ${
                            isFlipped ? "text-indigo-100" : "text-slate-400"
                          }`}
                        >
                          Nhấn vào thẻ hoặc phím Space để lật
                        </span>
                      </div>
                    </div>

                    {/* Điều hướng & Đánh dấu đã thuộc */}
                    <div className="w-full max-w-xl mt-6 flex items-center justify-between gap-4">
                      <button
                        onClick={prevCard}
                        className="p-3 rounded-2xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-700 dark:text-slate-200"
                      >
                        <ChevronLeft size={20} />
                      </button>

                      <button
                        onClick={() => toggleMastered(currentCard.id)}
                        className={`px-5 py-2.5 rounded-2xl font-bold text-sm flex items-center gap-2 transition ${
                          currentCard.mastered
                            ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-600"
                        }`}
                      >
                        <CheckCircle2 size={18} />
                        {currentCard.mastered ? "Đã thuộc thẻ này" : "Đánh dấu đã thuộc"}
                      </button>

                      <button
                        onClick={nextCard}
                        className="p-3 rounded-2xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-slate-700 dark:text-slate-200"
                      >
                        <ChevronRight size={20} />
                      </button>
                    </div>
                  </div>
                )
              ) : (
                /* CHẾ ĐỘ DANH SÁCH & CHỈNH SỬA */
                <div className="flex-1 overflow-y-auto p-5 space-y-3">
                  {cards.map((card, index) => (
                    <div
                      key={card.id}
                      className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex flex-col md:flex-row gap-3 items-start"
                    >
                      <span className="text-xs font-bold text-slate-400 pt-2 w-6 shrink-0">
                        #{index + 1}
                      </span>
                      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3 w-full">
                        <textarea
                          value={card.front}
                          onChange={(e) => updateCard(card.id, "front", e.target.value)}
                          rows={2}
                          className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500 resize-none"
                        />
                        <textarea
                          value={card.back}
                          onChange={(e) => updateCard(card.id, "back", e.target.value)}
                          rows={2}
                          className="w-full p-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-sm text-slate-800 dark:text-slate-100 focus:outline-none focus:border-indigo-500 resize-none"
                        />
                      </div>
                      <div className="flex md:flex-col gap-1.5 shrink-0">
                        <button
                          onClick={() => toggleMastered(card.id)}
                          title="Đánh dấu đã thuộc"
                          className={`p-2 rounded-lg transition ${
                            card.mastered
                              ? "text-emerald-500 bg-emerald-50 dark:bg-emerald-950/40"
                              : "text-slate-400 hover:text-emerald-500"
                          }`}
                        >
                          <CheckCircle2 size={16} />
                        </button>
                        <button
                          onClick={() => deleteCard(card.id)}
                          title="Xóa thẻ"
                          className="p-2 rounded-lg text-slate-400 hover:text-rose-500 transition"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
