"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Bug,
  Check,
  Code2,
  Copy,
  Lightbulb,
  Loader2,
  MousePointerClick,
  Sparkles,
  Terminal,
  AlertTriangle,
} from "lucide-react";

type Mode = "debug" | "explain";

interface DebugResult {
  detectedLanguage: string;
  errorLine: string;
  rootCause: string;
  fixedCode: string;
  preventionTip: string;
}

interface LineExplanation {
  lineNumber: number;
  code: string;
  summary: string;
  detail: string;
}

interface ExplainResult {
  detectedLanguage: string;
  overview: string;
  complexity?: string;
  lineExplanations: LineExplanation[];
}

interface DeepLineExplanation {
  lineNumber: number;
  lineContent: string;
  role: string;
  detailedExplanation: string;
  exampleOrNote?: string;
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
  const [mode, setMode] = useState<Mode>("debug");
  const [language, setLanguage] = useState("auto");
  const [code, setCode] = useState("");
  const [errorLog, setErrorLog] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<DebugResult | null>(null);
  const [explainResult, setExplainResult] = useState<ExplainResult | null>(null);
  const [selectedLine, setSelectedLine] = useState<number | null>(null);
  const [deepLineCache, setDeepLineCache] = useState<Record<number, DeepLineExplanation>>({});
  const [loadingLine, setLoadingLine] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);

  const codeLines = code.split(/\r?\n/);

  const handleAnalyze = async () => {
    if (!code.trim()) {
      setError("Vui lòng dán đoạn code cần kiểm tra.");
      return;
    }

    setLoading(true);
    setError("");
    setResult(null);
    setExplainResult(null);
    setSelectedLine(null);
    setDeepLineCache({});

    try {
      const res = await fetch("/api/sua-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, errorLog, language, mode }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể phân tích code.");
      }
      if (mode === "explain") {
        const exp = data.result as ExplainResult;
        setExplainResult(exp);
        if (exp.lineExplanations?.length) {
          setSelectedLine(exp.lineExplanations[0].lineNumber);
        }
      } else {
        setResult(data.result);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi.");
    } finally {
      setLoading(false);
    }
  };

  const handleExplainLineDeeper = async (lineNumber: number, lineContent: string) => {
    if (!lineContent.trim() || deepLineCache[lineNumber]) return;
    setLoadingLine(lineNumber);
    try {
      const res = await fetch("/api/sua-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          language,
          mode: "explain_line",
          lineNumber,
          lineContent,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể giải thích dòng code này.");
      }
      setDeepLineCache((prev) => ({ ...prev, [lineNumber]: data.result as DeepLineExplanation }));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi khi giải thích dòng code.");
    } finally {
      setLoadingLine(null);
    }
  };

  const handleSelectLine = (lineNumber: number, lineContent: string) => {
    setSelectedLine(lineNumber);
    const hasInitial = explainResult?.lineExplanations?.some((l) => l.lineNumber === lineNumber);
    if (!hasInitial && lineContent.trim() && !deepLineCache[lineNumber]) {
      void handleExplainLineDeeper(lineNumber, lineContent);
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {mode === "debug"
              ? "Dán đoạn code bị lỗi kèm thông báo từ compiler/console — AI sẽ chỉ ra dòng lỗi, giải thích nguyên nhân gốc rễ và đưa ra code đã sửa."
              : "Dán đoạn code bất kỳ — AI sẽ phân tích tổng quan và cho phép bạn bấm chọn từng câu/dòng code để xem giải thích chi tiết."}
          </p>

          <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shrink-0 self-start">
            <button
              type="button"
              onClick={() => {
                setMode("debug");
                setError("");
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                mode === "debug"
                  ? "bg-white dark:bg-slate-800 text-rose-600 dark:text-rose-400 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <Bug className="w-3.5 h-3.5" />
              Sửa lỗi
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("explain");
                setError("");
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer ${
                mode === "explain"
                  ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm"
                  : "text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200"
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              Phân tích & Giải thích
            </button>
          </div>
        </div>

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

            {mode === "debug" && (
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
            )}

            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 text-sm">
                {error}
              </div>
            )}

            <button
              onClick={handleAnalyze}
              disabled={loading}
              className={`w-full py-3 px-4 rounded-xl disabled:opacity-50 font-semibold text-white flex items-center justify-center gap-2 transition cursor-pointer shadow-sm ${
                mode === "explain"
                  ? "bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500"
                  : "bg-gradient-to-r from-rose-600 to-orange-600 hover:from-rose-500 hover:to-orange-500"
              }`}
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {mode === "explain" ? "Đang phân tích code..." : "Đang phân tích & tìm lỗi..."}
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  {mode === "explain" ? "Phân tích & Giải thích Code" : "Phân tích & Sửa lỗi"}
                </>
              )}
            </button>
          </div>

          {/* Output Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
            <h2 className="text-sm font-medium text-slate-700 dark:text-slate-300">Kết quả phân tích</h2>

            {!result && !explainResult && !loading && (
              <div className="h-80 flex flex-col items-center justify-center text-center text-slate-400 dark:text-slate-500 space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-6">
                {mode === "explain" ? (
                  <>
                    <BookOpen className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm">
                      Tổng quan đoạn code và bảng giải thích tương tác theo từng dòng sẽ hiển thị ở đây.
                    </p>
                  </>
                ) : (
                  <>
                    <Bug className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                    <p className="text-sm">
                      Kết quả chẩn đoán lỗi, giải thích nguyên nhân và code đã sửa sẽ hiển thị ở đây.
                    </p>
                  </>
                )}
              </div>
            )}

            {loading && (
              <div className="h-80 flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 space-y-3">
                <Loader2 className={`w-8 h-8 animate-spin ${mode === "explain" ? "text-blue-500" : "text-rose-500"}`} />
                <p className="text-sm">AI đang đọc từng dòng code của bạn...</p>
              </div>
            )}

            {mode === "explain" && explainResult && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-300 border border-blue-200 dark:border-blue-500/30 font-medium">
                    {explainResult.detectedLanguage}
                  </span>
                  {explainResult.complexity && (
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 font-medium">
                      {explainResult.complexity}
                    </span>
                  )}
                </div>

                <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5">
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    Tổng quan đoạn code
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap leading-relaxed">
                    {explainResult.overview}
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                      <MousePointerClick className="w-3.5 h-3.5" />
                      Chọn một dòng code để xem giải thích chi tiết
                    </span>
                  </div>
                  <div className="rounded-xl bg-slate-900 dark:bg-slate-950 border border-slate-800 overflow-hidden max-h-64 overflow-y-auto font-mono text-xs">
                    {codeLines.map((line, idx) => {
                      const lineNum = idx + 1;
                      const isEmpty = !line.trim();
                      const isSelected = selectedLine === lineNum;
                      const hasExp = explainResult.lineExplanations?.some((l) => l.lineNumber === lineNum);
                      return (
                        <button
                          key={lineNum}
                          type="button"
                          disabled={isEmpty}
                          onClick={() => handleSelectLine(lineNum, line)}
                          className={`w-full text-left flex items-start gap-3 px-3 py-1.5 transition ${
                            isEmpty
                              ? "opacity-40 cursor-default"
                              : isSelected
                              ? "bg-blue-600/25 border-l-2 border-blue-400 cursor-pointer"
                              : "hover:bg-slate-800/80 cursor-pointer"
                          }`}
                        >
                          <span className="w-6 shrink-0 text-right text-slate-500 select-none">{lineNum}</span>
                          <span className={`flex-1 whitespace-pre overflow-x-auto ${hasExp || isSelected ? "text-slate-100" : "text-slate-300"}`}>
                            {line || " "}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedLine !== null && (
                  <div className="p-4 rounded-xl bg-blue-50/70 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 space-y-2.5">
                    {(() => {
                      const lineExp = explainResult.lineExplanations?.find((l) => l.lineNumber === selectedLine);
                      const deepExp = deepLineCache[selectedLine];
                      const lineText = codeLines[selectedLine - 1] || "";
                      return (
                        <>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                              Giải thích dòng {selectedLine}
                            </span>
                            {!deepExp && lineText.trim() && (
                              <button
                                type="button"
                                onClick={() => handleExplainLineDeeper(selectedLine, lineText)}
                                disabled={loadingLine === selectedLine}
                                className="text-xs px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-medium flex items-center gap-1.5 transition cursor-pointer"
                              >
                                {loadingLine === selectedLine ? (
                                  <>
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                    Đang phân tích sâu...
                                  </>
                                ) : (
                                  <>
                                    <Sparkles className="w-3 h-3" />
                                    Giải thích sâu hơn
                                  </>
                                )}
                              </button>
                            )}
                          </div>

                          <pre className="p-2.5 rounded-lg bg-slate-900 text-blue-200 font-mono text-xs overflow-x-auto">
                            <code>{lineText}</code>
                          </pre>

                          {lineExp && (
                            <div className="space-y-1">
                              <p className="text-sm font-medium text-slate-900 dark:text-white">{lineExp.summary}</p>
                              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                                {lineExp.detail}
                              </p>
                            </div>
                          )}

                          {loadingLine === selectedLine && !deepExp && (
                            <div className="flex items-center gap-2 text-xs text-blue-600 dark:text-blue-400">
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                              Đang lấy giải thích chi tiết cho dòng {selectedLine}...
                            </div>
                          )}

                          {deepExp && (
                            <div className="pt-2 border-t border-blue-200/70 dark:border-blue-500/20 space-y-1.5">
                              <p className="text-xs font-semibold text-blue-700 dark:text-blue-300">
                                Phân tích chuyên sâu: {deepExp.role}
                              </p>
                              <p className="text-xs text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                                {deepExp.detailedExplanation}
                              </p>
                              {deepExp.exampleOrNote && (
                                <p className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-500/10 p-2 rounded-lg">
                                  <span className="font-semibold">Lưu ý / Ví dụ: </span>
                                  {deepExp.exampleOrNote}
                                </p>
                              )}
                            </div>
                          )}
                        </>
                      );
                    })()}
                  </div>
                )}
              </div>
            )}

            {mode === "debug" && result && (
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
