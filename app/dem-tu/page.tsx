"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Type, AlignLeft, Clock, Hash, FileText, Trash2 } from "lucide-react";

export default function WordCounter() {
  const [text, setText] = useState("");

  // --- LOGIC TÍNH TOÁN (Tự động chạy mỗi khi text thay đổi) ---
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
  const charCount = text.length;
  const charNoSpaceCount = text.replace(/\s/g, "").length;
  const sentenceCount = text.split(/[.!?]+/).filter(s => s.trim().length > 0).length;
  const paragraphCount = text.split(/\n+/).filter(p => p.trim().length > 0).length;
  
  // Tính thời gian đọc (Trung bình 1 phút đọc được 200 từ)
  const readingTimeMinutes = wordCount / 200;
  const readingTimeText = readingTimeMinutes < 1 
    ? (wordCount > 0 ? "< 1 phút" : "0 phút") 
    : `${Math.ceil(readingTimeMinutes)} phút`;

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
          {text && (
            <button 
              onClick={() => setText("")}
              className="px-4 py-2 rounded-lg text-sm font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition flex items-center gap-2"
            >
              <Trash2 size={16} /> Xóa văn bản
            </button>
          )}
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-6xl mx-auto px-6 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          
          {/* CỘT TRÁI: NHẬP VĂN BẢN */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden h-[600px] flex flex-col">
              <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 flex items-center gap-2 text-sm font-semibold text-slate-500">
                <FileText size={16} /> Dán hoặc gõ văn bản của bạn vào đây
              </div>
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Bắt đầu nhập..."
                className="flex-1 w-full p-6 resize-none focus:outline-none bg-transparent dark:text-white text-slate-800 text-base leading-relaxed"
                spellCheck={false}
              />
            </div>
          </div>

          {/* CỘT PHẢI: THỐNG KÊ */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              
              {/* Card: Số từ */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center gap-2 text-slate-500 mb-2">
                  <Hash size={16} className="text-blue-500" />
                  <span className="text-xs font-bold uppercase tracking-wider">Số từ</span>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white">
                  {wordCount.toLocaleString()}
                </div>
              </div>

              {/* Card: Ký tự */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center gap-2 text-slate-500 mb-2">
                  <Type size={16} className="text-emerald-500" />
                  <span className="text-xs font-bold uppercase tracking-wider">Ký tự</span>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white">
                  {charCount.toLocaleString()}
                </div>
                <div className="text-xs text-slate-400 mt-1">{charNoSpaceCount} không dấu cách</div>
              </div>

              {/* Card: Câu */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center gap-2 text-slate-500 mb-2">
                  <AlignLeft size={16} className="text-purple-500" />
                  <span className="text-xs font-bold uppercase tracking-wider">Câu</span>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white">
                  {sentenceCount.toLocaleString()}
                </div>
              </div>

              {/* Card: Đoạn văn */}
              <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center gap-2 text-slate-500 mb-2">
                  <FileText size={16} className="text-amber-500" />
                  <span className="text-xs font-bold uppercase tracking-wider">Đoạn văn</span>
                </div>
                <div className="text-3xl font-extrabold text-slate-900 dark:text-white">
                  {paragraphCount.toLocaleString()}
                </div>
              </div>
            </div>

            {/* Card: Thời gian đọc (To hơn) */}
            <div className="bg-gradient-to-br from-rose-500 to-orange-500 p-6 rounded-2xl shadow-lg shadow-rose-500/20 text-white">
              <div className="flex items-center gap-2 mb-2 opacity-90">
                <Clock size={18} />
                <span className="text-sm font-bold uppercase tracking-wider">Thời gian đọc</span>
              </div>
              <div className="text-4xl font-extrabold">
                {readingTimeText}
              </div>
              <p className="text-sm opacity-80 mt-2">Dựa trên tốc độ đọc trung bình 200 từ/phút.</p>
            </div>
            
            {/* Gợi ý */}
            <div className="bg-blue-50 dark:bg-blue-500/10 p-4 rounded-2xl border border-blue-100 dark:border-blue-500/20 text-sm text-blue-700 dark:text-blue-300">
              <strong>Mẹo:</strong> Bạn có thể dùng công cụ này để đếm số từ cho bài luận, kiểm tra giới hạn ký tự của bài đăng mạng xã hội, hoặc ước lượng thời gian thuyết trình.
            </div>

          </div>
        </div>
      </main>
    </div>
  );
}