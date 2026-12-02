"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
  ArrowLeft, ShieldCheck, Search, AlertCircle, Download,
  FileText, Link as LinkIcon, ExternalLink, Highlighter,
} from "lucide-react";

type Source = { source: string; link: string; sentence: string; score: number };
type Result = { plagiarism: number; checkedSentences: number; sources: Source[] };
type Status = "high" | "medium" | "low";

// Độ tương đồng từ ngữ giữa 2 câu (Jaccard)
const wordSim = (a: string, b: string) => {
  const wa = new Set(a.toLowerCase().split(/\s+/).filter(Boolean));
  const wb = new Set(b.toLowerCase().split(/\s+/).filter(Boolean));
  const inter = [...wa].filter(w => wb.has(w)).length;
  const union = new Set([...wa, ...wb]).size;
  return union === 0 ? 0 : inter / union;
};

export default function PlagiarismChecker() {
  const [text, setText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"text" | "sentences" | "sources">("text");
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [sortBy, setSortBy] = useState<"score" | "name">("score");

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  // Phân tích từng câu: match với sources, xác định status
  const analyzed = useMemo(() => {
    if (!result) return [];
    const parts = text.split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
    return parts.map(sentence => {
      const matches = result.sources.filter(s => wordSim(s.sentence, sentence) >= 0.5);
      const maxScore = matches.length ? Math.max(...matches.map(m => m.score)) : 0;
      const status: Status = maxScore >= 0.7 ? "high" : maxScore >= 0.3 ? "medium" : "low";
      return { sentence, matches, maxScore, status };
    });
  }, [text, result]);

  const stats = useMemo(() => ({
    total: analyzed.length,
    high: analyzed.filter(s => s.status === "high").length,
    medium: analyzed.filter(s => s.status === "medium").length,
    low: analyzed.filter(s => s.status === "low").length,
  }), [analyzed]);

  const filteredSources = useMemo(() => {
    if (!result) return [];
    let arr = [...result.sources];
    if (filter === "high") arr = arr.filter(s => s.score >= 0.7);
    else if (filter === "medium") arr = arr.filter(s => s.score >= 0.3 && s.score < 0.7);
    else if (filter === "low") arr = arr.filter(s => s.score < 0.3);
    if (sortBy === "score") arr.sort((a, b) => b.score - a.score);
    else arr.sort((a, b) => a.source.localeCompare(b.source));
    return arr;
  }, [result, filter, sortBy]);

  const handleCheck = async () => {
    if (text.length < 30) { setError("Vui lòng nhập ít nhất 30 ký tự."); return; }
    setIsLoading(true); setError(""); setResult(null);
    try {
      const res = await fetch("/api/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Lỗi server");
      setResult(data);
      setTab("text");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Không kết nối được server.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleExport = () => {
    if (!result) return;
    const report = {
      generatedAt: new Date().toISOString(),
      wordCount, textLength: text.length,
      plagiarism: result.plagiarism,
      checkedSentences: result.checkedSentences,
      stats,
      sources: result.sources,
      sentences: analyzed.map(a => ({
        sentence: a.sentence, status: a.status, score: a.maxScore, matches: a.matches.length,
      })),
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `plagiarism-report-${Date.now()}.json`; a.click();
    URL.revokeObjectURL(url);
  };

  const getScoreColor = (s: number) => s < 20 ? "text-emerald-500" : s < 50 ? "text-amber-500" : "text-rose-500";
  const getScoreBg = (s: number) => s < 20
    ? `conic-gradient(#10b981 0% ${s}%, #e2e8f0 ${s}% 100%)`
    : s < 50
      ? `conic-gradient(#f59e0b 0% ${s}%, #e2e8f0 ${s}% 100%)`
      : `conic-gradient(#ef4444 0% ${s}%, #e2e8f0 ${s}% 100%)`;

  const statusColor = (s: Status) =>
    s === "high" ? "text-rose-600 dark:text-rose-400 bg-rose-100 dark:bg-rose-500/20"
    : s === "medium" ? "text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-500/20"
    : "text-emerald-600 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-500/20";

  const statusLabel = (s: Status) => s === "high" ? "Sao chép" : s === "medium" ? "Tương tự" : "Duy nhất";

  const highlightClass = (s: Status) =>
    s === "high" ? "bg-rose-100 dark:bg-rose-500/20 border-b-2 border-rose-400"
    : s === "medium" ? "bg-amber-100 dark:bg-amber-500/20 border-b-2 border-amber-400"
    : "";

  const renderHighlighted = () => {
    if (!result) return <span className="text-slate-500">{text || "Chưa có văn bản..."}</span>;
    const map = new Map<string, Status>();
    analyzed.forEach(a => map.set(a.sentence, a.status));
    const parts = text.split(/(?<=[.!?])\s+/);
    return parts.map((p, i) => {
      const s = map.get(p.trim()) || "low";
      return <span key={i} className={`${highlightClass(s)} px-0.5 rounded`}>{p}{" "}</span>;
    });
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans selection:bg-blue-500/30 pb-20">
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center gap-4">
          <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
            <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
          </Link>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck size={18} className="text-blue-500" /> Kiểm tra Đạo văn
          </h1>
          {result && (
            <button onClick={handleExport} className="ml-auto flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 transition">
              <Download size={16} /> Xuất báo cáo
            </button>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* LEFT: INPUT */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col h-[500px]">
              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Dán văn bản cần kiểm tra (tối thiểu 30 ký tự)..."
                className="flex-1 w-full p-6 resize-none focus:outline-none bg-transparent dark:text-white text-slate-800 text-base leading-relaxed"
              />
              <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-100 dark:border-slate-800 flex justify-between items-center">
                <span className="text-sm font-medium text-slate-500">{wordCount} từ</span>
                <button
                  onClick={handleCheck}
                  disabled={isLoading || wordCount === 0}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition-all disabled:opacity-50 flex items-center gap-2 shadow-lg shadow-blue-500/20"
                >
                  {isLoading ? (
                    <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Đang quét...</>
                  ) : (
                    <><Search size={18} /> Kiểm tra chuyên sâu</>
                  )}
                </button>
              </div>
            </div>
            {error && (
              <div className="p-4 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-xl flex items-center gap-2 text-sm font-medium border border-rose-200 dark:border-rose-500/20">
                <AlertCircle size={18} /> {error}
              </div>
            )}
          </div>

          {/* RIGHT: ANALYSIS */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-sm min-h-[500px] flex flex-col">
            {!result ? (
              <div className="flex-1 flex flex-col items-center justify-center text-slate-400 py-16">
                <ShieldCheck size={64} className="mb-4 opacity-20" />
                <p className="text-lg font-medium">Chưa có kết quả</p>
                <p className="text-sm text-center max-w-xs mt-2">Nhập văn bản và nhấn &quot;Kiểm tra chuyên sâu&quot; để xem phân tích chi tiết.</p>
              </div>
            ) : (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500 flex flex-col h-full">
                {/* Score + stats */}
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-24 h-24 shrink-0 rounded-full flex items-center justify-center" style={{ background: getScoreBg(result.plagiarism) }}>
                    <div className="w-[72px] h-[72px] bg-white dark:bg-slate-900 rounded-full flex items-center justify-center flex-col">
                      <span className={`text-xl font-extrabold ${getScoreColor(result.plagiarism)}`}>{result.plagiarism}%</span>
                      <span className="text-[9px] font-semibold text-slate-500 uppercase tracking-widest">Trùng lặp</span>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 flex-1">
                    <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800">
                      <div className="text-xs text-slate-500">Tổng câu</div>
                      <div className="text-lg font-bold text-slate-800 dark:text-white">{stats.total}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-100 dark:border-rose-500/20">
                      <div className="text-xs text-rose-600 dark:text-rose-400">Sao chép</div>
                      <div className="text-lg font-bold text-rose-600 dark:text-rose-400">{stats.high}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-100 dark:border-amber-500/20">
                      <div className="text-xs text-amber-600 dark:text-amber-400">Tương tự</div>
                      <div className="text-lg font-bold text-amber-600 dark:text-amber-400">{stats.medium}</div>
                    </div>
                    <div className="p-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-100 dark:border-emerald-500/20">
                      <div className="text-xs text-emerald-600 dark:text-emerald-400">Duy nhất</div>
                      <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400">{stats.low}</div>
                    </div>
                  </div>
                </div>

                {/* Tabs */}
                <div className="flex gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-950 mb-4">
                  {([
                    { k: "text", label: "Văn bản", icon: Highlighter },
                    { k: "sentences", label: "Câu", icon: FileText },
                    { k: "sources", label: "Nguồn", icon: LinkIcon },
                  ] as const).map(t => (
                    <button
                      key={t.k}
                      onClick={() => setTab(t.k)}
                      className={`flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-sm font-semibold transition ${
                        tab === t.k ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm" : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                      }`}
                    >
                      <t.icon size={14} /> {t.label}
                    </button>
                  ))}
                </div>

                {/* Tab content */}
                <div className="flex-1 overflow-y-auto pr-1">
                  {tab === "text" && (
                    <div>
                      <div className="flex flex-wrap gap-3 mb-3 text-xs text-slate-600 dark:text-slate-400">
                        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-rose-200 border-b-2 border-rose-400 rounded inline-block" /> Sao chép</span>
                        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-amber-200 border-b-2 border-amber-400 rounded inline-block" /> Tương tự</span>
                        <span className="flex items-center gap-1"><span className="w-3 h-3 bg-slate-100 dark:bg-slate-800 rounded inline-block" /> Duy nhất</span>
                      </div>
                      <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-2xl text-sm leading-relaxed text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                        {renderHighlighted()}
                      </div>
                    </div>
                  )}

                  {tab === "sentences" && (
                    <div className="space-y-2">
                      {analyzed.length === 0 ? (
                        <p className="text-sm text-slate-500 text-center py-8">Không có câu nào.</p>
                      ) : analyzed.map((a, i) => (
                        <div key={i} className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950">
                          <div className="flex items-start gap-2 mb-1">
                            <span className="text-xs font-bold text-slate-400 shrink-0">#{i + 1}</span>
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${statusColor(a.status)}`}>{statusLabel(a.status)}</span>
                            {a.maxScore > 0 && <span className="text-[10px] font-bold text-slate-500 ml-auto">{Math.round(a.maxScore * 100)}%</span>}
                          </div>
                          <p className="text-sm text-slate-700 dark:text-slate-300">{a.sentence}</p>
                          {a.matches.length > 0 && (
                            <p className="text-xs text-slate-500 mt-1">{a.matches.length} nguồn trùng khớp</p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {tab === "sources" && (
                    <div>
                      <div className="flex gap-2 mb-3">
                        <select value={filter} onChange={e => setFilter(e.target.value as "all" | "high" | "medium" | "low")} className="text-xs px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                          <option value="all">Tất cả</option>
                          <option value="high">Cao (≥70%)</option>
                          <option value="medium">TB (30-70%)</option>
                          <option value="low">Thấp (&lt;30%)</option>
                        </select>
                        <select value={sortBy} onChange={e => setSortBy(e.target.value as "score" | "name")} className="text-xs px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">
                          <option value="score">Theo điểm</option>
                          <option value="name">Theo tên</option>
                        </select>
                      </div>
                      {filteredSources.length === 0 ? (
                        <div className="text-center py-8 text-emerald-500 bg-emerald-50 dark:bg-emerald-500/10 rounded-2xl">
                          <p className="font-bold">Không có nguồn nào</p>
                          <p className="text-sm mt-1">Thử đổi bộ lọc hoặc văn bản của bạn sạch.</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {filteredSources.map((src, i) => (
                            <div key={i} className="p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-blue-300 transition">
                              <div className="flex justify-between items-start gap-2 mb-1">
                                <a href={src.link} target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-600 dark:text-blue-400 hover:underline line-clamp-2 text-sm flex items-center gap-1">
                                  {src.source} <ExternalLink size={12} className="shrink-0" />
                                </a>
                                <span className={`px-2 py-0.5 text-xs font-bold rounded-md shrink-0 ${
                                  src.score >= 0.7 ? "bg-rose-100 dark:bg-rose-500/20 text-rose-600 dark:text-rose-400"
                                  : src.score >= 0.3 ? "bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400"
                                  : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                                }`}>{Math.round(src.score * 100)}%</span>
                              </div>
                              <p className="text-xs text-slate-500 dark:text-slate-400 italic line-clamp-2">&quot;{src.sentence}&quot;</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}