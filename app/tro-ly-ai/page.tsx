"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, Sparkles, Send, Copy, Check, MessageSquare,
  Edit3, Languages, AlertCircle, RefreshCw
} from "lucide-react";

type Mode = "chat" | "rewrite" | "translate";

export default function AIAssistant() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState("");
  const [mode, setMode] = useState<Mode>("chat");
  const [language, setLanguage] = useState("Tiếng Anh");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const handleSubmit = async () => {
    if (!input.trim()) return;
    
    setIsLoading(true);
    setError("");
    setResult("");

    try {
      const res = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: input, mode, language }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi xử lý");

      setResult(data.result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi xử lý");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!result) return;
    navigator.clipboard.writeText(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Chuyển chế độ thì reset kết quả cũ
  const changeMode = (m: Mode) => {
    setMode(m);
    setResult("");
    setError("");
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans selection:bg-blue-500/30 pb-20">
      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center gap-4">
          <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
            <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
          </Link>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles size={18} className="text-amber-500" /> Trợ lý AI
          </h1>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-8">
        
        {/* MODE SELECTOR */}
        <div className="flex flex-wrap items-center gap-2 mb-6">
          <button
            onClick={() => changeMode("chat")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              mode === "chat"
                ? "bg-amber-500 text-white shadow-lg shadow-amber-500/20"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            <MessageSquare size={16} /> Hỏi đáp
          </button>
          
          <button
            onClick={() => changeMode("rewrite")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              mode === "rewrite"
                ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            <Edit3 size={16} /> Viết lại đoạn văn
          </button>
          
          <button
            onClick={() => changeMode("translate")}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all ${
              mode === "translate"
                ? "bg-emerald-600 text-white shadow-lg shadow-emerald-500/20"
                : "bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800"
            }`}
          >
            <Languages size={16} /> Dịch thuật
          </button>

          {/* Language Selector for Translate Mode */}
          {mode === "translate" && (
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="ml-auto px-4 py-2.5 rounded-xl text-sm font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 outline-none focus:ring-2 focus:ring-emerald-500/50"
            >
              <option value="Tiếng Anh">Sang Tiếng Anh</option>
              <option value="Tiếng Việt">Sang Tiếng Việt</option>
              <option value="Tiếng Nhật">Sang Tiếng Nhật</option>
              <option value="Tiếng Trung">Sang Tiếng Trung</option>
              <option value="Tiếng Hàn">Sang Tiếng Hàn</option>
              <option value="Tiếng Pháp">Sang Tiếng Pháp</option>
            </select>
          )}
        </div>

        {/* MAIN SPLIT VIEW */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* CỘT TRÁI: INPUT */}
          <div className="flex flex-col h-[550px]">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col h-full">
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center">
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  {mode === "chat" ? "Câu hỏi của bạn" : mode === "rewrite" ? "Đoạn văn gốc" : "Văn bản cần dịch"}
                </span>
                <span className="text-xs font-medium text-slate-400">{input.length} ký tự</span>
              </div>
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={
                  mode === "chat" ? "Hỏi AI bất cứ điều gì (VD: Giải thích về Python)..." :
                  mode === "rewrite" ? "Dán đoạn văn cần viết lại sao cho tự nhiên hơn..." :
                  "Dán văn bản cần dịch vào đây..."
                }
                className="flex-1 w-full p-6 resize-none focus:outline-none bg-transparent dark:text-white text-slate-800 text-base leading-relaxed"
              />
              <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                <button
                  onClick={handleSubmit}
                  disabled={isLoading || !input.trim()}
                  className={`px-8 py-3 rounded-xl text-white font-bold transition-all disabled:opacity-50 flex items-center gap-2 shadow-lg ${
                    mode === "chat" ? "bg-amber-500 hover:bg-amber-400 shadow-amber-500/20" :
                    mode === "rewrite" ? "bg-blue-600 hover:bg-blue-500 shadow-blue-500/20" :
                    "bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/20"
                  }`}
                >
                  {isLoading ? (
                    <><RefreshCw size={18} className="animate-spin" /> Đang xử lý...</>
                  ) : (
                    <><Send size={18} /> {mode === "chat" ? "Gửi câu hỏi" : "Bắt đầu xử lý"}</>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* CỘT PHẢI: OUTPUT */}
          <div className="flex flex-col h-[550px]">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col h-full relative">
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center">
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Kết quả từ AI</span>
                {result && (
                  <button
                    onClick={handleCopy}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                  >
                    {copied ? <><Check size={14} className="text-emerald-500" /> Đã chép</> : <><Copy size={14} /> Copy</>}
                  </button>
                )}
              </div>
              
              <div className="flex-1 p-6 overflow-y-auto">
                {error ? (
                  <div className="p-4 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-xl flex items-start gap-3 text-sm font-medium border border-rose-200 dark:border-rose-500/20">
                    <AlertCircle size={18} className="shrink-0 mt-0.5" /> 
                    <p>{error}</p>
                  </div>
                ) : result ? (
                  <div className="text-slate-800 dark:text-slate-200 text-base leading-relaxed whitespace-pre-wrap animate-in fade-in duration-500">
                    {result}
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-400">
                    <Sparkles size={48} className="mb-4 opacity-20" />
                    <p className="text-sm font-medium text-center">Kết quả sẽ xuất hiện ở đây</p>
                  </div>
                )}
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}