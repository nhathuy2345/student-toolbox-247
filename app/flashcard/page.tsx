"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Layers, RefreshCw, AlertCircle, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";

type Flashcard = {
  front: string;
  back: string;
};

export default function FlashcardGenerator() {
  const [text, setText] = useState("");
  const [cards, setCards] = useState<Flashcard[] | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGenerate = async () => {
    if (!text.trim()) return;
    setIsLoading(true);
    setError("");
    setCards(null);
    setCurrentIndex(0);
    setIsFlipped(false);

    try {
      const res = await fetch("/api/flashcard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || "Lỗi xử lý");
      
      setCards(data.cards);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi xử lý");
    } finally {
      setIsLoading(false);
    }
  };

  const nextCard = () => {
    if (!cards) return;
    setIsFlipped(false);
    setTimeout(() => setCurrentIndex((prev) => (prev + 1) % cards.length), 150);
  };

  const prevCard = () => {
    if (!cards) return;
    setIsFlipped(false);
    setTimeout(() => setCurrentIndex((prev) => (prev - 1 + cards.length) % cards.length), 150);
  };

  const resetDeck = () => {
    setCurrentIndex(0);
    setIsFlipped(false);
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans pb-10 flex flex-col h-screen">
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl shrink-0">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center gap-4">
          <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
            <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
          </Link>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Layers size={18} className="text-indigo-500" /> Tạo Flashcard Ôn tập
          </h1>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-6 flex flex-col lg:flex-row gap-6 overflow-hidden">
        
        {/* CỘT TRÁI: NHẬP LIỆU */}
        <div className="w-full lg:w-1/3 flex flex-col gap-4 shrink-0">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col flex-1 h-125 lg:h-auto">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center">
              <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Nội dung cần học</span>
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Dán bài giảng, ghi chú, hoặc đoạn văn bản vào đây. AI sẽ tự động tạo câu hỏi và câu trả lời..."
              className="flex-1 w-full p-5 resize-none focus:outline-none bg-transparent dark:text-white text-slate-800 text-sm leading-relaxed"
            />
            <div className="p-4 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={handleGenerate}
                disabled={isLoading || !text.trim()}
                className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/20"
              >
                {isLoading ? (
                  <><RefreshCw size={18} className="animate-spin" /> Đang tạo thẻ...</>
                ) : (
                  <><Layers size={18} /> Tạo bộ Flashcard</>
                )}
              </button>
              {error && (
                <p className="text-rose-500 text-xs mt-3 flex items-center gap-1"><AlertCircle size={12}/> {error}</p>
              )}
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: GIAO DIỆN LẬT THẺ */}
        <div className="w-full lg:w-2/3 flex flex-col items-center justify-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden min-h-125">
          
          {!cards ? (
            <div className="flex flex-col items-center justify-center text-slate-400 p-6 text-center">
              <Layers size={64} className="mb-4 opacity-20" />
              <p className="text-lg font-medium">Chưa có Flashcard</p>
              <p className="text-sm mt-2 max-w-xs">Nhập nội dung và bấm &quot;Tạo bộ Flashcard&quot;, AI sẽ thiết kế thẻ ghi nhớ cho bạn.</p>
            </div>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 md:p-12">
              
              {/* Thanh tiến trình */}
              <div className="w-full max-w-md flex justify-between items-center mb-8 text-sm font-semibold text-slate-500">
                <span>Thẻ {currentIndex + 1} / {cards.length}</span>
                <button onClick={resetDeck} className="flex items-center gap-1 hover:text-indigo-500 transition">
                  <RotateCcw size={14} /> Làm mới
                </button>
              </div>

              {/* THẺ 3D */}
              <div 
                className="relative w-full max-w-md aspect-4/3 cursor-pointer group"
                style={{ perspective: "1000px" }}
                onClick={() => setIsFlipped(!isFlipped)}
              >
                <div 
                  className="w-full h-full relative transition-all duration-500 ease-in-out"
                  style={{ 
                    transformStyle: "preserve-3d",
                    transform: isFlipped ? "rotateY(180deg)" : "rotateY(0deg)"
                  }}
                >
                  {/* MẶT TRƯỚC */}
                  <div 
                    className="absolute inset-0 bg-white dark:bg-slate-800 rounded-3xl shadow-xl border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center p-8 text-center"
                    style={{ backfaceVisibility: "hidden" }}
                  >
                    <span className="text-xs font-bold uppercase tracking-widest text-indigo-500 mb-4 bg-indigo-50 dark:bg-indigo-500/10 px-3 py-1 rounded-full">Câu hỏi</span>
                    <h3 className="text-2xl font-bold text-slate-800 dark:text-white leading-relaxed">{cards[currentIndex].front}</h3>
                    <p className="text-sm text-slate-400 mt-8 group-hover:text-indigo-400 transition">Nhấn để xem đáp án</p>
                  </div>

                  {/* MẶT SAU */}
                  <div 
                    className="absolute inset-0 bg-linear-to-tr from-indigo-500 to-purple-500 rounded-3xl shadow-xl border border-indigo-400 flex flex-col items-center justify-center p-8 text-center"
                    style={{ backfaceVisibility: "hidden", transform: "rotateY(180deg)" }}
                  >
                    <span className="text-xs font-bold uppercase tracking-widest text-white/80 mb-4 bg-white/20 px-3 py-1 rounded-full">Câu trả lời</span>
                    <h3 className="text-xl md:text-2xl font-medium text-white leading-relaxed">{cards[currentIndex].back}</h3>
                    <p className="text-sm text-white/60 mt-8">Nhấn để lật lại</p>
                  </div>
                </div>
              </div>

              {/* Nút điều hướng */}
              <div className="flex items-center gap-6 mt-12">
                <button 
                  onClick={(e) => { e.stopPropagation(); prevCard(); }} 
                  className="w-14 h-14 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
                >
                  <ChevronLeft size={24} />
                </button>
                <div className="w-3 h-3 rounded-full bg-indigo-500"></div>
                <button 
                  onClick={(e) => { e.stopPropagation(); nextCard(); }} 
                  className="w-14 h-14 rounded-full bg-indigo-600 flex items-center justify-center text-white hover:bg-indigo-500 shadow-lg shadow-indigo-500/30 transition"
                >
                  <ChevronRight size={24} />
                </button>
              </div>

            </div>
          )}
        </div>

      </main>
    </div>
  );
}