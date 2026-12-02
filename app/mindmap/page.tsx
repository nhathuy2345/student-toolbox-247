"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, Network, RefreshCw, AlertCircle, Maximize } from "lucide-react";

export default function MindMapGenerator() {
  const [text, setText] = useState("");
  const [markdown, setMarkdown] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  
  const svgRef = useRef<SVGSVGElement>(null);
  const mmRef = useRef<{ destroy: () => void; fit: () => void } | null>(null);

  // Khởi tạo và cập nhật Markmap khi có markdown mới
  useEffect(() => {
    if (!markdown || !svgRef.current) return;

    let frameId: number;
    let timerId: NodeJS.Timeout;

    const renderMap = async () => {
      const { Transformer } = await import("markmap-lib");
      const { Markmap } = await import("markmap-view");

      const transformer = new Transformer();
      const { root } = transformer.transform(markdown);

      // Dọn dẹp instance cũ và thẻ SVG cũ nếu có
      if (mmRef.current) {
        mmRef.current.destroy();
        mmRef.current = null;
      }
      if (svgRef.current) {
        svgRef.current.innerHTML = "";
      }

      // Đợi 1 nhịp để React và Trình duyệt tính toán xong Layout
      frameId = requestAnimationFrame(() => {
        if (!svgRef.current) return;
        
        // Ép cứng kích thước để tránh lỗi SVGLength
        svgRef.current.style.width = '100%';
        svgRef.current.style.height = '100%';

        mmRef.current = Markmap.create(
          svgRef.current,
          {
            autoFit: true,
            duration: 500,
            paddingX: 20,
            spacingVertical: 10,
            spacingHorizontal: 80,
          },
          root
        );
        
        // Căn giữa lại một lần nữa cho chắc chắn
        timerId = setTimeout(() => {
          if (mmRef.current) mmRef.current.fit();
        }, 150);
      });
    };

    renderMap();

    // Cleanup function
    return () => {
      if (frameId) cancelAnimationFrame(frameId);
      if (timerId) clearTimeout(timerId);
      if (mmRef.current) {
        mmRef.current.destroy();
        mmRef.current = null;
      }
    };
  }, [markdown]);

  const handleGenerate = async () => {
    if (!text.trim()) return;
    setIsLoading(true);
    setError("");
    setMarkdown("");

    try {
      const res = await fetch("/api/mindmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      
      if (!res.ok) throw new Error(data.error || "Lỗi xử lý");
      
      setMarkdown(data.markdown);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi xử lý");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans pb-10 flex flex-col h-screen">
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl shrink-0">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center gap-4">
          <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
            <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
          </Link>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Network size={18} className="text-violet-500" /> Sơ đồ Tư duy AI
          </h1>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-6 flex flex-col lg:flex-row gap-6 overflow-hidden">
        
        {/* CỘT TRÁI: NHẬP LIỆU */}
        <div className="w-full lg:w-1/3 flex flex-col gap-4 shrink-0">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col flex-1">
            <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center">
              <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Dàn ý / Văn bản</span>
            </div>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Dán dàn ý tiểu luận, nội dung chương sách, hoặc các ý chính vào đây..."
              className="flex-1 w-full p-5 resize-none focus:outline-none bg-transparent dark:text-white text-slate-800 text-sm leading-relaxed"
            />
            <div className="p-4 border-t border-slate-100 dark:border-slate-800">
              <button
                onClick={handleGenerate}
                disabled={isLoading || !text.trim()}
                className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-violet-500/20"
              >
                {isLoading ? (
                  <><RefreshCw size={18} className="animate-spin" /> Đang vẽ sơ đồ...</>
                ) : (
                  <><Network size={18} /> Tạo Sơ đồ Tư duy</>
                )}
              </button>
              {error && (
                <p className="text-rose-500 text-xs mt-3 flex items-center gap-1"><AlertCircle size={12}/> {error}</p>
              )}
            </div>
          </div>
        </div>

        {/* CỘT PHẢI: SƠ ĐỒ */}
        <div className="w-full lg:w-2/3 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden flex flex-col min-h-125">
          <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center absolute top-0 left-0 right-0 z-10">
            <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Sơ đồ tương tác (Kéo thả / Zoom)</span>
            {markdown && (
              <span className="text-xs text-slate-500 flex items-center gap-1">
                <Maximize size={12} /> Dùng chuột để tương tác
              </span>
            )}
          </div>

          {/* Thêm class relative để thẻ SVG bên trong có thể absolute */}
          <div className="flex-1 mt-14 bg-slate-50/30 dark:bg-slate-950/30 overflow-hidden relative">
            {markdown ? (
              <svg 
                ref={svgRef} 
                // Dùng absolute và inset-0 để phủ kín toàn bộ khung chứa
                className="absolute inset-0 w-full h-full" 
              />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 p-6 text-center">
                <Network size={64} className="mb-4 opacity-20" />
                <p className="text-base font-medium">Chưa có sơ đồ</p>
                <p className="text-sm mt-2 max-w-xs">Nhập dàn ý và bấm &quot;Tạo Sơ đồ Tư duy&quot;, AI sẽ tự động vẽ cây kiến thức cho bạn.</p>
              </div>
            )}
          </div>
        </div>

      </main>
    </div>
  );
}