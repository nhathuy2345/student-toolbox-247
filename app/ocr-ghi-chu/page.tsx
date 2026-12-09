"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  Check,
  Copy,
  FileText,
  ImagePlus,
  Loader2,
  Sparkles,
} from "lucide-react";

export default function OcrGhiChuPage() {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>("image/jpeg");
  const [extraPrompt, setExtraPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [markdown, setMarkdown] = useState("");
  const [copied, setCopied] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("Vui lòng chọn tệp hình ảnh (JPG, PNG, WEBP...).");
      return;
    }

    setError("");
    setMimeType(file.type);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      setPreviewUrl(dataUrl);
      const base64 = dataUrl.split(",")[1];
      setImageBase64(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleProcess = async () => {
    if (!imageBase64) {
      setError("Vui lòng tải lên ảnh chụp bảng hoặc slide.");
      return;
    }

    setLoading(true);
    setError("");
    setMarkdown("");

    try {
      const res = await fetch("/api/ocr-ghi-chu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, mimeType, extraPrompt }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Không thể xử lý ảnh.");
      }
      setMarkdown(data.markdown);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Đã xảy ra lỗi.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopy = async () => {
    if (!markdown) return;
    await navigator.clipboard.writeText(markdown);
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
            <Camera size={18} className="text-violet-500" /> Chuyển Ảnh bảng / Slide thành Ghi chú
          </h1>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-8 space-y-6">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Tải lên ảnh chụp bảng viết tay hoặc slide giảng viên — AI bóc tách chữ, định dạng Markdown sạch đẹp và giải thích công thức khó.
        </p>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upload Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
            <label className="block border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-violet-500 rounded-xl p-6 text-center cursor-pointer transition bg-slate-50 dark:bg-slate-950/60">
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              {previewUrl ? (
                <div className="space-y-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="max-h-72 mx-auto rounded-lg object-contain border border-slate-200 dark:border-slate-800"
                  />
                  <p className="text-xs text-slate-500 dark:text-slate-400">Nhấn để chọn ảnh khác</p>
                </div>
              ) : (
                <div className="py-10 space-y-2">
                  <ImagePlus className="w-10 h-10 mx-auto text-slate-400 dark:text-slate-500" />
                  <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    Nhấn để tải lên ảnh chụp bảng hoặc slide
                  </p>
                  <p className="text-xs text-slate-500">Hỗ trợ JPG, PNG, WEBP</p>
                </div>
              )}
            </label>

            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Yêu cầu thêm (không bắt buộc)
              </label>
              <input
                type="text"
                value={extraPrompt}
                onChange={(e) => setExtraPrompt(e.target.value)}
                placeholder="Ví dụ: Giải thích kỹ công thức tích phân ở góc phải..."
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none focus:border-violet-500"
              />
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400 text-sm">
                {error}
              </div>
            )}

            <button
              onClick={handleProcess}
              disabled={loading || !imageBase64}
              className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 disabled:opacity-50 font-semibold text-white flex items-center justify-center gap-2 transition cursor-pointer shadow-sm"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Đang bóc tách & giải thích...
                </>
              ) : (
                <>
                  <Sparkles className="w-5 h-5" />
                  Chuyển thành Ghi chú
                </>
              )}
            </button>
          </div>

          {/* Output Panel */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <FileText className="w-4 h-4 text-violet-500" />
                Ghi chú Markdown
              </h2>
              {markdown && (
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
                      Sao chép Markdown
                    </>
                  )}
                </button>
              )}
            </div>

            {!markdown && !loading && (
              <div className="h-80 flex flex-col items-center justify-center text-center text-slate-400 dark:text-slate-500 space-y-2 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <Camera className="w-10 h-10 text-slate-300 dark:text-slate-600" />
                <p className="text-sm">
                  Nội dung chữ được bóc tách và giải thích công thức sẽ hiển thị tại đây.
                </p>
              </div>
            )}

            {loading && (
              <div className="h-80 flex flex-col items-center justify-center text-slate-500 dark:text-slate-400 space-y-3">
                <Loader2 className="w-8 h-8 animate-spin text-violet-500" />
                <p className="text-sm">Gemini Vision đang đọc ảnh của bạn...</p>
              </div>
            )}

            {markdown && (
              <pre className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-sm text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed max-h-[520px] overflow-y-auto font-sans">
                {markdown}
              </pre>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
