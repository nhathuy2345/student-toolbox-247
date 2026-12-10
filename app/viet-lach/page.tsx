"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Wand2, CheckCircle2, RefreshCw, GraduationCap, MessageSquare } from "lucide-react";
import { QuotaBanner } from "@/app/components/QuotaBanner";
import { ExportResultBar } from "@/app/components/ExportResultBar";

export default function WritingAssistant() {
  const [inputText, setInputText] = useState("");
  const [outputText, setOutputText] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [quotaRefresh, setQuotaRefresh] = useState(0);

  const processText = async (type: "academic" | "paraphrase" | "grammar") => {
    if (!inputText.trim()) return;

    setIsProcessing(true);
    setError(null);

    try {
      const res = await fetch("/api/viet-lach", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Đã có lỗi xảy ra. Vui lòng thử lại.");
        setIsProcessing(false);
        setQuotaRefresh((n) => n + 1);
        return;
      }
    } catch {
      setError("Không thể kết nối đến máy chủ. Vui lòng thử lại.");
      setIsProcessing(false);
      return;
    }

    setTimeout(() => {
      let result = inputText;

      if (type === "grammar") {
        result = result.replace(/\s+/g, " ").trim();
        result = result.charAt(0).toUpperCase() + result.slice(1);
        result = result.replace(/([.!?]\s+)([a-z])/g, (match, p1, p2) => p1 + p2.toUpperCase());
      } else if (type === "academic") {
        const academicDict: Record<string, string> = {
          rất: "vô cùng",
          nhiều: "đa dạng",
          "cho thấy": "chứng minh rằng",
          "vì vậy": "do đó",
          nhưng: "tuy nhiên",
          và: "đồng thời",
          em: "tác giả",
          mình: "tác giả",
          tốt: "hiệu quả",
        };

        let academicResult = result;
        Object.keys(academicDict).forEach((key) => {
          const regex = new RegExp(`\\b${key}\\b`, "gi");
          academicResult = academicResult.replace(regex, academicDict[key]);
        });
        result = academicResult;
      } else if (type === "paraphrase") {
        result = `Theo góc nhìn tổng quan, có thể nhận định rằng: ${result.toLowerCase()}`;
        result = result.charAt(0).toUpperCase() + result.slice(1);
      }

      setOutputText(result);
      setIsProcessing(false);
      setQuotaRefresh((n) => n + 1);

      fetch("/api/history", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tool: "Viết lách",
          title:
            type === "grammar"
              ? "Sửa lỗi chính tả"
              : type === "academic"
              ? "Văn phong Học thuật"
              : "Paraphrase câu văn",
          inputPreview: inputText.slice(0, 180),
          output: result,
        }),
      }).catch(() => {});
    }, 1000);
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans selection:bg-indigo-500/30 pb-20">
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center gap-4">
          <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
            <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
          </Link>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Wand2 size={18} className="text-indigo-500" /> Trợ lý Viết lách
          </h1>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-8">
        <QuotaBanner toolType="aiTools" refreshKey={quotaRefresh} rateLimitError={error || undefined} />

        {/* THANH CÔNG CỤ */}
        <div className="flex flex-wrap gap-3 mb-6 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <button
            onClick={() => processText("grammar")}
            disabled={isProcessing || !inputText}
            className="flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 rounded-xl font-semibold hover:bg-blue-100 transition disabled:opacity-50"
          >
            <CheckCircle2 size={16} /> Sửa lỗi chính tả
          </button>
          <button
            onClick={() => processText("academic")}
            disabled={isProcessing || !inputText}
            className="flex items-center gap-2 px-4 py-2 bg-indigo-50 dark:bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 rounded-xl font-semibold hover:bg-indigo-100 transition disabled:opacity-50"
          >
            <GraduationCap size={16} /> Văn phong Học thuật
          </button>
          <button
            onClick={() => processText("paraphrase")}
            disabled={isProcessing || !inputText}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 rounded-xl font-semibold hover:bg-emerald-100 transition disabled:opacity-50"
          >
            <MessageSquare size={16} /> Viết lại câu (Paraphrase)
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/20 text-rose-600 dark:text-rose-400 text-sm font-medium flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Link href="/nang-cap" className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition">
              Nâng cấp gói
            </Link>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col h-[500px]">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm font-semibold text-slate-500">
              Văn bản gốc
            </div>
            <textarea
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Dán đoạn văn của bạn vào đây..."
              className="flex-1 w-full p-6 resize-none focus:outline-none bg-transparent dark:text-white text-slate-800 text-base leading-relaxed"
            />
            <div className="px-6 py-3 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center text-xs text-slate-400">
              <span>{inputText.length} ký tự</span>
              <button
                onClick={() => {
                  setInputText("");
                  setOutputText("");
                }}
                className="hover:text-rose-500 transition"
              >
                Xóa hết
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col h-[500px] relative">
            <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm font-semibold text-indigo-500 flex flex-wrap justify-between items-center gap-2">
              <span>Kết quả</span>
              <ExportResultBar content={outputText} title="Kết quả Trợ lý Viết lách" filename="viet-lach" />
            </div>

            {isProcessing ? (
              <div className="flex-1 flex flex-col items-center justify-center text-indigo-500">
                <RefreshCw size={32} className="animate-spin mb-4" />
                <p className="font-medium animate-pulse">AI đang xử lý văn bản...</p>
              </div>
            ) : (
              <textarea
                value={outputText}
                readOnly
                placeholder="Kết quả sẽ hiện ở đây..."
                className="flex-1 w-full p-6 resize-none focus:outline-none bg-transparent text-indigo-900 dark:text-indigo-100 text-base leading-relaxed"
              />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
