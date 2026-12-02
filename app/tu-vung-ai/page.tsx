"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Languages, RefreshCw, AlertCircle, BookA, Volume2 } from "lucide-react";

type VocabItem = {
  word: string;
  ipa: string;
  type: string;
  cefr: "A1" | "A2" | "B1" | "B2" | "C1" | "C2";
  meaning: string;
  example: string;
};

export default function VocabAnalyzer() {
  const [text, setText] = useState("");
  const [vocabList, setVocabList] = useState<VocabItem[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<string>("ALL");

  const handleAnalyze = async () => {
    if (!text.trim()) return;
    setIsLoading(true);
    setError("");
    setVocabList(null);

    try {
      const res = await fetch("/api/vocab", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || "Lỗi xử lý");
      
      setVocabList(data.vocab);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi xử lý");
    } finally {
      setIsLoading(false);
    }
  };

  // Lọc danh sách theo CEFR
  const filteredList = useMemo(() => {
    if (!vocabList) return [];
    if (filter === "ALL") return vocabList;
    return vocabList.filter((v) => v.cefr === filter);
  }, [vocabList, filter]);

  // Lấy màu cho từng cấp độ CEFR
  const getCEFRColor = (cefr: string) => {
    switch (cefr) {
      case "A1":
      case "A2": return "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/30";
      case "B1":
      case "B2": return "bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/20 dark:text-amber-400 dark:border-amber-500/30";
      case "C1":
      case "C2": return "bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-500/20 dark:text-rose-400 dark:border-rose-500/30";
      default: return "bg-slate-100 text-slate-700";
    }
  };

  // Đọc to từ vựng (Web Speech API)
  const speak = (word: string) => {
    const utterance = new SpeechSynthesisUtterance(word);
    utterance.lang = "en-US";
    window.speechSynthesis.speak(utterance);
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans pb-10 flex flex-col h-screen">
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl shrink-0">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center gap-4">
          <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
            <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
          </Link>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Languages size={18} className="text-sky-500" /> Phân tích Từ vựng Anh ngữ
          </h1>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-6 flex flex-col lg:flex-row gap-6 overflow-hidden">
        
        {/* CỘT TRÁI: NHẬP LIỆU */}
        <div className="w-full lg:w-1/3 flex flex-col gap-4 shrink-0">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col flex-1 h-125 lg:h-auto">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center">
              <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Đoạn văn tiếng Anh</span>
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Dán một đoạn văn bản tiếng Anh (bài báo, IELTS Reading, truyện...) vào đây để AI trích xuất từ vựng..."
              className="flex-1 w-full p-5 resize-none focus:outline-none bg-transparent dark:text-white text-slate-800 text-sm leading-relaxed"
            />
            <div className="p-4 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={handleAnalyze}
                disabled={isLoading || !text.trim()}
                className="w-full py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20"
              >
                {isLoading ? (
                  <><RefreshCw size={18} className="animate-spin" /> Đang phân tích...</>
                ) : (
                  <><BookA size={18} /> Phân tích Từ vựng</>
                )}
              </button>
              {error && (
                <p className="text-rose-500 text-xs mt-3 flex items-center gap-1"><AlertCircle size={12}/> {error}</p>
              )}
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: KẾT QUẢ */}
        <div className="w-full lg:w-2/3 flex flex-col gap-4">
          
          {/* Bộ lọc CEFR */}
          {vocabList && (
            <div className="flex flex-wrap gap-2 p-1 bg-slate-200/50 dark:bg-slate-900 rounded-xl">
              {["ALL", "A1", "A2", "B1", "B2", "C1", "C2"].map((level) => (
                <button
                  key={level}
                  onClick={() => setFilter(level)}
                  className={`px-4 py-2 rounded-lg text-sm font-bold transition flex-1 ${
                    filter === level 
                      ? "bg-white dark:bg-slate-800 text-sky-600 dark:text-sky-400 shadow-sm" 
                      : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                  }`}
                >
                  {level === "ALL" ? "Tất cả" : level}
                </button>
              ))}
            </div>
          )}

          {/* Danh sách từ vựng */}
          <div className="flex-1 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 overflow-y-auto max-h-[calc(100vh-200px)]">
            {!vocabList ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 py-20">
                <Languages size={64} className="mb-4 opacity-20" />
                <p className="text-lg font-medium">Chưa có từ vựng</p>
                <p className="text-sm text-center max-w-xs mt-2">Nhập đoạn văn bản và bấm &quot;Phân tích&quot; để AI trích xuất từ vựng cho bạn.</p>
              </div>
            ) : filteredList.length === 0 ? (
              <div className="text-center py-16 text-slate-500">
                Không có từ vựng nào ở trình độ {filter}.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredList.map((item, idx) => (
                  <div key={idx} className="p-5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 hover:border-sky-300 dark:hover:border-sky-500/50 transition-colors">
                    
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h3 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                          {item.word}
                          <button onClick={() => speak(item.word)} className="text-sky-500 hover:text-sky-600 transition" title="Nghe phát âm">
                            <Volume2 size={16} />
                          </button>
                        </h3>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-sm font-medium text-slate-500 font-mono">{item.ipa}</span>
                          <span className="text-xs font-semibold text-slate-400 bg-slate-200 dark:bg-slate-800 px-2 py-0.5 rounded">{item.type}</span>
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 text-xs font-bold rounded-lg border ${getCEFRColor(item.cefr)}`}>
                        {item.cefr}
                      </span>
                    </div>

                    <div className="mt-3 space-y-2 text-sm">
                      <p className="text-slate-800 dark:text-slate-200 font-medium">
                        <span className="text-slate-400">Nghĩa:</span> {item.meaning}
                      </p>
                      <div className="p-3 bg-white dark:bg-slate-900 rounded-xl border border-slate-100 dark:border-slate-800 italic text-slate-600 dark:text-slate-400">
                        &quot;{item.example}&quot;
                      </div>
                    </div>

                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

      </main>
    </div>
  );
}