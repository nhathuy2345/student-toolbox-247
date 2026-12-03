"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Network,
  RefreshCw,
  AlertCircle,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Focus,
  Download,
  Copy,
  Check,
  Sparkles,
  FileCode2,
  FileText,
  Trash2,
} from "lucide-react";

type DepthLevel = "compact" | "balanced" | "detailed";
type LeftTab = "input" | "markdown";

interface MarkmapInstance {
  destroy: () => void;
  fit: () => Promise<void> | void;
  rescale: (scale: number) => Promise<void> | void;
}

const SAMPLE_PROMPTS = [
  {
    label: "Ôn thi Lịch sử",
    text: "Cách mạng công nghiệp lần thứ tư (4.0) bắt đầu từ đầu thế kỷ 21, dựa trên nền tảng công nghệ số và tích hợp các công nghệ thông minh. Các trụ cột chính gồm Trí tuệ nhân tạo (AI), Internet vạn vật (IoT), Dữ liệu lớn (Big Data), Điện toán đám mây và Công nghệ sinh học. Tác động tích cực là tăng năng suất lao động, tối ưu hóa quy trình sản xuất và tạo ra nhiều ngành nghề mới. Tuy nhiên cũng đặt ra thách thức về thất nghiệp do tự động hóa, an ninh mạng và khoảng cách giàu nghèo.",
  },
  {
    label: "Kế hoạch học tập",
    text: "Kế hoạch ôn thi cuối kỳ trong 4 tuần: Tuần 1 tổng hợp toàn bộ đề cương, phân loại môn khó và môn dễ, lập thời gian biểu chi tiết. Tuần 2 tập trung học lý thuyết trọng tâm, vẽ sơ đồ tư duy cho từng chương và ghi chú công thức quan trọng. Tuần 3 luyện giải đề thi các năm trước, bấm giờ như thi thật và chấm lỗi sai. Tuần 4 ôn lại các lỗi hay mắc, nghỉ ngơi hợp lý và giữ tinh thần thoải mái.",
  },
  {
    label: "Kiến thức React",
    text: "React là thư viện JavaScript xây dựng giao diện người dùng dựa trên Component. Các khái niệm cốt lõi gồm JSX để viết UI, Props để truyền dữ liệu từ cha xuống con, và State để quản lý trạng thái nội bộ. Hooks quan trọng gồm useState quản lý state, useEffect xử lý side effects như gọi API, useRef tham chiếu DOM hoặc giữ giá trị không gây re-render, và useMemo/useCallback để tối ưu hiệu năng.",
  },
];

export default function MindMapGenerator() {
  const [text, setText] = useState("");
  const [markdown, setMarkdown] = useState("");
  const [depth, setDepth] = useState<DepthLevel>("balanced");
  const [activeTab, setActiveTab] = useState<LeftTab>("input");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const svgRef = useRef<SVGSVGElement>(null);
  const mmRef = useRef<MarkmapInstance | null>(null);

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

      if (mmRef.current) {
        mmRef.current.destroy();
        mmRef.current = null;
      }
      if (svgRef.current) {
        svgRef.current.innerHTML = "";
      }

      frameId = requestAnimationFrame(() => {
        if (!svgRef.current) return;

        svgRef.current.style.width = "100%";
        svgRef.current.style.height = "100%";

        mmRef.current = Markmap.create(
          svgRef.current,
          {
            autoFit: true,
            duration: 400,
            paddingX: 20,
            spacingVertical: 10,
            spacingHorizontal: 80,
          },
          root
        ) as unknown as MarkmapInstance;

        timerId = setTimeout(() => {
          if (mmRef.current) mmRef.current.fit();
        }, 150);
      });
    };

    renderMap();

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
      if (timerId) clearTimeout(timerId);
      if (mmRef.current) {
        mmRef.current.destroy();
        mmRef.current = null;
      }
    };
  }, [markdown]);

  // Fit lại khi chuyển chế độ toàn màn hình
  useEffect(() => {
    if (!mmRef.current) return;
    const timer = setTimeout(() => {
      mmRef.current?.fit();
    }, 150);
    return () => clearTimeout(timer);
  }, [isFullscreen]);

  const handleGenerate = useCallback(async () => {
    if (!text.trim() || isLoading) return;
    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("/api/mindmap", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, depth }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || "Lỗi xử lý");

      setMarkdown(data.markdown);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi xử lý");
    } finally {
      setIsLoading(false);
    }
  }, [text, depth, isLoading]);

  const handleCopyMarkdown = async () => {
    if (!markdown) return;
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadSVG = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(svgRef.current);
    const blob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "mindmap.svg";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadPNG = () => {
    if (!svgRef.current) return;
    const svgEl = svgRef.current;
    const rect = svgEl.getBoundingClientRect();
    const scale = 2; // Độ phân giải cao 2x
    const width = Math.max(rect.width, 800);
    const height = Math.max(rect.height, 600);

    const clonedSvg = svgEl.cloneNode(true) as SVGSVGElement;
    clonedSvg.setAttribute("width", String(width));
    clonedSvg.setAttribute("height", String(height));

    const serializer = new XMLSerializer();
    const svgString = serializer.serializeToString(clonedSvg);
    const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);

    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = width * scale;
      canvas.height = height * scale;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = document.documentElement.classList.contains("dark") ? "#09090b" : "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.scale(scale, scale);
        ctx.drawImage(img, 0, 0, width, height);
        const pngUrl = canvas.toDataURL("image/png");
        const a = document.createElement("a");
        a.href = pngUrl;
        a.download = "mindmap.png";
        a.click();
      }
      URL.revokeObjectURL(url);
    };
    img.src = url;
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans flex flex-col h-screen">
      <header className="sticky top-0 z-40 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl shrink-0">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
              <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
            </Link>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Network size={18} className="text-violet-500" /> Sơ đồ Tư duy AI
            </h1>
          </div>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800/80 px-3 py-1.5 rounded-full">
            <Sparkles size={13} className="text-violet-500" /> Hỗ trợ chỉnh sửa Markdown trực tiếp & Xuất PNG/SVG
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full px-6 py-6 flex flex-col lg:flex-row gap-6 overflow-hidden">
        {/* CỘT TRÁI: NHẬP LIỆU & CHỈNH SỬA MARKDOWN */}
        {!isFullscreen && (
          <div className="w-full lg:w-[380px] xl:w-[420px] flex flex-col gap-4 shrink-0 h-full overflow-hidden">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col flex-1">
              {/* Tabs chuyển đổi */}
              <div className="px-3 pt-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex items-center justify-between gap-2">
                <div className="flex gap-1">
                  <button
                    onClick={() => setActiveTab("input")}
                    className={`px-3.5 py-2 text-xs font-bold rounded-t-xl flex items-center gap-1.5 transition ${
                      activeTab === "input"
                        ? "bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-400 border-t border-x border-slate-200 dark:border-slate-800"
                        : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                    }`}
                  >
                    <FileText size={14} /> Văn bản nguồn
                  </button>
                  <button
                    onClick={() => setActiveTab("markdown")}
                    className={`px-3.5 py-2 text-xs font-bold rounded-t-xl flex items-center gap-1.5 transition ${
                      activeTab === "markdown"
                        ? "bg-white dark:bg-slate-900 text-violet-600 dark:text-violet-400 border-t border-x border-slate-200 dark:border-slate-800"
                        : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                    }`}
                  >
                    <FileCode2 size={14} /> Sửa Markdown
                  </button>
                </div>

                {activeTab === "input" && text && (
                  <button
                    onClick={() => setText("")}
                    title="Xóa văn bản"
                    className="p-1.5 text-slate-400 hover:text-rose-500 transition rounded-lg"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              {activeTab === "input" ? (
                <>
                  {/* Mẫu gợi ý nhanh */}
                  <div className="px-4 pt-3 pb-2 flex flex-wrap gap-1.5 border-b border-slate-100/70 dark:border-slate-800/70">
                    <span className="text-[11px] font-medium text-slate-400 self-center mr-1">Thử mẫu:</span>
                    {SAMPLE_PROMPTS.map((sample) => (
                      <button
                        key={sample.label}
                        onClick={() => setText(sample.text)}
                        className="text-[11px] px-2.5 py-1 rounded-full bg-violet-50 dark:bg-violet-950/40 text-violet-600 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/50 transition font-medium"
                      >
                        {sample.label}
                      </button>
                    ))}
                  </div>

                  <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                        e.preventDefault();
                        handleGenerate();
                      }
                    }}
                    placeholder="Dán dàn ý tiểu luận, nội dung chương sách, hoặc các ý chính vào đây... (Ctrl+Enter để tạo nhanh)"
                    className="flex-1 w-full p-5 resize-none focus:outline-none bg-transparent dark:text-white text-slate-800 text-sm leading-relaxed"
                  />

                  {/* Tùy chọn độ chi tiết & Nút tạo */}
                  <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3 bg-slate-50/30 dark:bg-slate-900/30">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Độ chi tiết:</span>
                      <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg">
                        {(
                          [
                            { id: "compact", label: "Ngắn gọn" },
                            { id: "balanced", label: "Cân bằng" },
                            { id: "detailed", label: "Chi tiết" },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            onClick={() => setDepth(opt.id)}
                            className={`px-2.5 py-1 text-[11px] font-semibold rounded-md transition ${
                              depth === opt.id
                                ? "bg-white dark:bg-slate-700 text-violet-600 dark:text-violet-300 shadow-xs"
                                : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={handleGenerate}
                      disabled={isLoading || !text.trim()}
                      className="w-full py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2 shadow-lg shadow-violet-500/20"
                    >
                      {isLoading ? (
                        <>
                          <RefreshCw size={18} className="animate-spin" /> Đang vẽ sơ đồ...
                        </>
                      ) : (
                        <>
                          <Network size={18} /> Tạo Sơ đồ Tư duy
                        </>
                      )}
                    </button>

                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span>{text.trim().length} ký tự (tối thiểu 20)</span>
                      <span>Ctrl + Enter</span>
                    </div>

                    {error && (
                      <p className="text-rose-500 text-xs flex items-center gap-1.5 bg-rose-50 dark:bg-rose-950/30 p-2.5 rounded-xl">
                        <AlertCircle size={14} className="shrink-0" /> {error}
                      </p>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col">
                  <div className="px-4 py-2.5 bg-violet-50/50 dark:bg-violet-950/20 border-b border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                    Chỉnh sửa trực tiếp mã Markdown (<code className="font-mono text-violet-600 dark:text-violet-400">#</code>,{" "}
                    <code className="font-mono text-violet-600 dark:text-violet-400">##</code>,{" "}
                    <code className="font-mono text-violet-600 dark:text-violet-400">-</code>) để cập nhật sơ đồ ngay lập tức.
                  </div>
                  <textarea
                    value={markdown}
                    onChange={(e) => setMarkdown(e.target.value)}
                    placeholder="# Chủ đề chính&#10;## Ý chính 1&#10;- Ý phụ 1.1&#10;- Ý phụ 1.2"
                    className="flex-1 w-full p-5 resize-none focus:outline-none bg-transparent dark:text-slate-200 text-slate-800 text-xs font-mono leading-relaxed"
                  />
                </div>
              )}
            </div>
          </div>
        )}

        {/* CỘT PHẢI: SƠ ĐỒ */}
        <div
          className={`${
            isFullscreen ? "fixed inset-4 z-50" : "flex-1 min-h-125"
          } bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden flex flex-col`}
        >
          {/* Thanh công cụ trên sơ đồ */}
          <div className="px-5 py-3 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-md flex flex-wrap justify-between items-center gap-2 z-10">
            <span className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
              Sơ đồ tương tác
              <span className="text-xs font-normal text-slate-400 hidden sm:inline">(Kéo thả / Cuộn để zoom)</span>
            </span>

            {markdown && (
              <div className="flex items-center gap-1.5 flex-wrap">
                <button
                  onClick={() => mmRef.current?.rescale(1.2)}
                  title="Phóng to"
                  className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition"
                >
                  <ZoomIn size={16} />
                </button>
                <button
                  onClick={() => mmRef.current?.rescale(0.8)}
                  title="Thu nhỏ"
                  className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition"
                >
                  <ZoomOut size={16} />
                </button>
                <button
                  onClick={() => mmRef.current?.fit()}
                  title="Căn giữa vừa khung"
                  className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition"
                >
                  <Focus size={16} />
                </button>

                <div className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1" />

                <button
                  onClick={handleCopyMarkdown}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition flex items-center gap-1"
                >
                  {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                  {copied ? "Đã chép" : "Markdown"}
                </button>

                <button
                  onClick={handleDownloadSVG}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition flex items-center gap-1"
                >
                  <Download size={14} /> SVG
                </button>

                <button
                  onClick={handleDownloadPNG}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-violet-50 dark:bg-violet-950/50 text-violet-600 dark:text-violet-300 hover:bg-violet-100 dark:hover:bg-violet-900/50 transition flex items-center gap-1"
                >
                  <Download size={14} /> PNG
                </button>

                <button
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  title={isFullscreen ? "Thu nhỏ" : "Toàn màn hình"}
                  className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition"
                >
                  {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
                </button>
              </div>
            )}
          </div>

          <div className="flex-1 bg-slate-50/30 dark:bg-slate-950/30 overflow-hidden relative">
            {markdown ? (
              <svg ref={svgRef} className="absolute inset-0 w-full h-full" />
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 p-6 text-center">
                <Network size={64} className="mb-4 opacity-20" />
                <p className="text-base font-medium text-slate-600 dark:text-slate-300">Chưa có sơ đồ</p>
                <p className="text-sm mt-2 max-w-sm">
                  Nhập dàn ý hoặc chọn một mẫu gợi ý bên trái, sau đó bấm &quot;Tạo Sơ đồ Tư duy&quot; để AI tự động vẽ cây kiến thức cho bạn.
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
