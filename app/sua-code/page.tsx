"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bug,
  Check,
  Code2,
  Copy,
  Lightbulb,
  Loader2,
  Sparkles,
  Terminal,
  AlertTriangle,
} from "lucide-react";

interface DebugResult {
  detectedLanguage: string;
  errorLine: string;
  rootCause: string;
  fixedCode: string;
  preventionTip: string;
}

const LANGUAGES = [
  { value: "auto", label: "Tự động nhận diện" },
  { value: "Python", label: "Python" },
  { value: "C++", label: "C / C++" },
  { value: "C#", label: "C#" },
  { value: "Java", label: "Java" },
  { value: "JavaScript / TypeScript", label: "JavaScript / TypeScript" },
  { value: "SQL", label: "SQL" },
];

export default function SuaCodePage() {
  const [language, setLanguage] = useState("auto");
  const [code, setCode] = useState("");
  const [errorLog, setErrorLog] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<DebugResult | null>(null);
  const [copied, setCopied] = useState(false);

  const handleAnalyze = async () => {
    if (!code.trim()) {
      setError("Vui lòng dán đoạn code cần kiểm tra.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);

    try {
      const res = await fetch("/api/sua-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, errorLog, language }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể phân tích code.");
      }
      setResult(data.result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!result?.fixedCode) return;
    await navigator.clipboard.writeText(result.fixedCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans pb-20">
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center gap-4">
          <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
            <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
          </Link>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Bug size={18} className="text-rose-500" /> Giải thích Code & Sửa lỗi AI
          </h1>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-8 space-y-6">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Dán đoạn code bị lỗi kèm thông báo từ compiler/console — AI sẽ chỉ ra dòng lỗi, giải thích nguyên nhân gốc rễ và đưa ra code đã sửa.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between gap-4">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <Code2 className="w-4 h-4 text-blue-500" />
                Đoạn code của bạn
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.value} value={lang.value}>
                    {lang.label}
                  </option>
                ))}
              </select>
            </div>

            <textarea
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="// Dán đoạn code bị lỗi vào đây (C++, C#, Java, Python, JS...)..."
              rows={12}
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-4 font-mono text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-blue-500 resize-y"
            />

            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <Terminal className="w-4 h-4 text-amber-500" />
                Thông báo lỗi từ Compiler / Console (không bắt buộc)
              </label>
              <textarea
                value={errorLog}
                onChange={(e) => setErrorLog(e.target.value)}
                placeholder="Ví dụ: TypeError: Cannot read properties of undefined (reading 'map')..."
                rows={4}
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 font-mono text-xs text-amber-700 dark:text-amber-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-amber-500 resize-y"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 text-sm">
                {error}
              </div>
            )}

            <button
              onClick={handleAnalyze}
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-rose-600 to-orange-600 hover:from-rose-500 hover:to-orange-500 disabled:opacity-50 font-semibold text-white flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Đang phân tích & tìm lỗi...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Phân tích & Sửa lỗi
                </>
              )}
            </button>
          </div>

          {/* Output Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
            <h2 className="text-sm font-medium text-slate-700 dark:text-slate-300">Kết quả phân tích</h2>

            {!result && !loading && (
              <div className="h-80 flex flex-col items-center justify-center text-center text-slate-400 dark:text-slate-500 space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <Bug className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                <p className="text-sm">
                  Kết quả chẩn đoán lỗi, giải thích nguyên nhân và code đã sửa sẽ hiển thị ở đây.
                </p>
              </div>
            )}

            {loading && (
              <div className="h-80 flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 space-y-3">
                <Loader2 className="w-8 h-8 animate-spin text-rose-500" />
                <p className="text-sm">AI đang đọc từng dòng code của bạn...</p>
              </div>
            )}

            {result && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30 font-medium">
                    {result.detectedLanguage}
                  </span>
                </div>

                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 space-y-1">
                  <div className="text-xs font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4" />
                    Vị trí gây lỗi
                  </div>
                  <p className="text-sm text-slate-800 dark:text-slate-200">{result.errorLine}</p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Nguyên nhân gốc rễ
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {result.rootCause}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                      Code đã sửa
                    </span>
                    <button
                      onClick={handleCopy}
                      className="inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition cursor-pointer"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-500" />
                          Đã sao chép
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Sao chép code
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="p-4 rounded-xl bg-slate-900 dark:bg-slate-950 border border-emerald-500/30 font-mono text-xs text-emerald-200 overflow-x-auto max-h-80">
                    <code>{result.fixedCode}</code>
                  </pre>
                </div>

                {result.preventionTip && (
                  <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 flex items-start gap-2.5">
                    <Lightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
                      <span className="font-semibold">Mẹo tránh lỗi: </span>
                      {result.preventionTip}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
