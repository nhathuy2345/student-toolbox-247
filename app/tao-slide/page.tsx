"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Presentation, RefreshCw, AlertCircle, Copy, Check, MonitorPlay } from "lucide-react";

type Slide = {
  slideNumber: number;
  title: string;
  bullets: string[];
};

export default function SlideGenerator() {
  const [topic, setTopic] = useState("");
  const [slideCount, setSlideCount] = useState(5);
  const [slides, setSlides] = useState<Slide[] | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setIsLoading(true);
    setError("");
    setSlides(null);

    try {
      const res = await fetch("/api/slide", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic, slideCount }),
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || "Lỗi xử lý");
      
      setSlides(data.slides);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi xử lý");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!slides) return;
    // Format thành text để dễ dán vào Word/PowerPoint
    let textToCopy = "";
    slides.forEach(s => {
      textToCopy += `--- SLIDE ${s.slideNumber}: ${s.title} ---\n`;
      s.bullets.forEach(b => {
        textToCopy += `+ ${b}\n`;
      });
      textToCopy += "\n";
    });
    
    navigator.clipboard.writeText(textToCopy);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans pb-10 flex flex-col h-screen">
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl shrink-0">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center gap-4">
          <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
            <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
          </Link>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Presentation size={18} className="text-fuchsia-500" /> Tạo Dàn ý Slide
          </h1>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-6 flex flex-col lg:flex-row gap-6 overflow-hidden">
        
        {/* CỘT TRÁI: NHẬP LIỆU */}
        <div className="w-full lg:w-1/3 flex flex-col gap-4 shrink-0">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col flex-1 h-125 lg:h-auto">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center">
              <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Chủ đề / Nội dung</span>
            </div>
            <textarea
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="VD: Thuyết trình về Biến đổi khí hậu, hoặc dán một bài tiểu luận vào đây..."
              className="flex-1 w-full p-5 resize-none focus:outline-none bg-transparent dark:text-white text-slate-800 text-sm leading-relaxed"
            />
            
            <div className="p-5 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                Số lượng Slide:
              </label>
              <select
                value={slideCount}
                onChange={(e) => setSlideCount(Number(e.target.value))}
                className="w-full mb-4 px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-fuchsia-500"
              >
                <option value={5}>5 Slide (Ngắn gọn)</option>
                <option value={10}>10 Slide (Tiêu chuẩn)</option>
                <option value={15}>15 Slide (Chi tiết)</option>
                <option value={20}>20 Slide (Chuyên sâu)</option>
              </select>

              <button
                onClick={handleGenerate}
                disabled={isLoading || !topic.trim()}
                className="w-full py-3 rounded-xl bg-fuchsia-600 hover:bg-fuchsia-500 text-white font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-fuchsia-500/20"
              >
                {isLoading ? (
                  <><RefreshCw size={18} className="animate-spin" /> Đang lên dàn ý...</>
                ) : (
                  <><MonitorPlay size={18} /> Tạo Dàn ý</>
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
          
          {slides && (
            <div className="flex justify-end">
              <button
                onClick={handleCopy}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold text-slate-700 dark:text-slate-300 shadow-sm transition"
              >
                {copied ? <><Check size={16} className="text-emerald-500" /> Đã chép toàn bộ</> : <><Copy size={16} /> Copy dàn ý</>}
              </button>
            </div>
          )}

          <div className="flex-1 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 overflow-y-auto max-h-[calc(100vh-200px)]">
            {!slides ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 py-20">
                <Presentation size={64} className="mb-4 opacity-20" />
                <p className="text-lg font-medium">Chưa có dàn ý</p>
                <p className="text-sm text-center max-w-xs mt-2">Nhập chủ đề thuyết trình và chọn số lượng slide, AI sẽ lên ý tưởng cho bạn.</p>
              </div>
            ) : (
              <div className="space-y-6">
                {slides.map((slide) => (
                  <div key={slide.slideNumber} className="relative pl-8 md:pl-0">
                    {/* Đường kẻ dọc kết nối các slide trên mobile */}
                    <div className="absolute left-3 top-10 bottom-0 w-0.5 bg-slate-200 dark:bg-slate-800 md:hidden"></div>
                    
                    <div className="md:flex gap-6 items-start">
                      {/* Số thứ tự Slide */}
                      <div className="hidden md:flex w-16 h-16 shrink-0 rounded-2xl bg-fuchsia-50 dark:bg-fuchsia-500/10 border border-fuchsia-100 dark:border-fuchsia-500/20 items-center justify-center flex-col text-fuchsia-600 dark:text-fuchsia-400">
                        <span className="text-xs font-bold uppercase tracking-widest">Slide</span>
                        <span className="text-2xl font-extrabold">{slide.slideNumber}</span>
                      </div>
                      
                      {/* Nội dung Slide */}
                      <div className="flex-1 bg-slate-50 dark:bg-slate-950 p-5 md:p-6 rounded-2xl border border-slate-100 dark:border-slate-800 hover:border-fuchsia-300 dark:hover:border-fuchsia-500/50 transition-colors relative">
                        {/* Chấm tròn trên mobile */}
                        <div className="absolute -left-6.75 top-6 w-4 h-4 rounded-full bg-fuchsia-500 border-4 border-white dark:border-slate-900 md:hidden"></div>
                        
                        <h3 className="text-lg font-bold text-slate-800 dark:text-slate-200 mb-4 flex items-center gap-2">
                          <span className="md:hidden text-fuchsia-500 text-sm">Slide {slide.slideNumber}:</span>
                          {slide.title}
                        </h3>
                        <ul className="space-y-3">
                          {slide.bullets.map((bullet, idx) => (
                            <li key={idx} className="flex items-start gap-3 text-slate-600 dark:text-slate-400 text-sm leading-relaxed">
                              <div className="w-1.5 h-1.5 rounded-full bg-fuchsia-400 mt-1.5 shrink-0" />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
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