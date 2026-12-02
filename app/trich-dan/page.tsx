"use client"; // Bắt buộc phải có vì trang này có tương tác (useState)

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Quote, Copy, CheckCircle2 } from "lucide-react";

export default function CitationGenerator() {
  const [author, setAuthor] = useState("");
  const [year, setYear] = useState("");
  const [title, setTitle] = useState("");
  const [style, setStyle] = useState("APA"); // APA, MLA, IEEE
  const [result, setResult] = useState("");
  const [copied, setCopied] = useState(false);

  const generateCitation = () => {
    if (!author || !title) return;

    let formatted = "";
    if (style === "APA") {
      formatted = `${author}. (${year || "n.d."}). ${title}.`;
    } else if (style === "MLA") {
      formatted = `${author}. "${title}." ${year || "n.d."}.`;
    } else if (style === "IEEE") {
      formatted = `[1] ${author}, "${title}," ${year || "n.d."}.`;
    }
    setResult(formatted);
    setCopied(false);
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans selection:bg-blue-500/30 pb-20">
      
      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl">
        <div className="max-w-3xl mx-auto px-6 h-16 flex items-center gap-4">
          <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
            <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
          </Link>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Quote size={18} className="text-purple-500" /> Tạo Trích Dẫn Tự Động
          </h1>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-3xl mx-auto px-6 pt-12">
        <div className="bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 shadow-xl">
          
          <div className="space-y-6">
            {/* Chọn kiểu trích dẫn */}
            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Định dạng</label>
              <div className="flex gap-3">
                {["APA", "MLA", "IEEE"].map((s) => (
                  <button
                    key={s}
                    onClick={() => setStyle(s)}
                    className={`px-6 py-2 rounded-xl text-sm font-bold transition-all ${
                      style === s 
                        ? "bg-purple-600 text-white shadow-lg shadow-purple-500/30 scale-105" 
                        : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Nhập thông tin */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Tên tác giả (Bắt buộc)</label>
                <input 
                  type="text" 
                  value={author} onChange={(e) => setAuthor(e.target.value)}
                  placeholder="VD: Nguyễn Văn A" 
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all dark:text-white"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Năm xuất bản</label>
                <input 
                  type="text" 
                  value={year} onChange={(e) => setYear(e.target.value)}
                  placeholder="VD: 2024" 
                  className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Tiêu đề sách/bài báo (Bắt buộc)</label>
              <input 
                type="text" 
                value={title} onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Trí tuệ nhân tạo và tương lai" 
                className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all dark:text-white"
              />
            </div>

            <button 
              onClick={generateCitation}
              disabled={!author || !title}
              className="w-full py-4 rounded-xl bg-gradient-to-r from-purple-600 to-blue-600 text-white font-bold text-lg hover:opacity-90 transition-all disabled:opacity-50 shadow-lg shadow-purple-500/20"
            >
              Tạo Trích Dẫn
            </button>
          </div>

          {/* KẾT QUẢ */}
          {result && (
            <div className="mt-8 p-6 bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/30 rounded-2xl relative group animate-in fade-in slide-in-from-bottom-4 duration-500">
              <p className="text-sm font-semibold text-purple-600 dark:text-purple-400 mb-2">Kết quả ({style}):</p>
              <p className="text-lg text-slate-800 dark:text-slate-200 font-medium leading-relaxed">
                {result}
              </p>
              
              <button 
                onClick={copyToClipboard}
                className="absolute top-4 right-4 p-2 rounded-lg bg-white dark:bg-slate-800 shadow-sm border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-purple-600 transition"
                title="Copy"
              >
                {copied ? <CheckCircle2 size={20} className="text-green-500" /> : <Copy size={20} />}
              </button>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}