"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { ArrowLeft, FileText, UploadCloud, Copy, Check, X, RefreshCw, AlertCircle } from "lucide-react";

export default function PDFToText() {
  const [text, setText] = useState("");
  const [fileName, setFileName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      setError("Vui lòng chỉ chọn file định dạng PDF.");
      return;
    }

    setFileName(file.name);
    setIsLoading(true);
    setError("");
    setText("");

        try {
      // 1. Import động thư viện
      const pdfjs = await import("pdfjs-dist");
      
      // 2. TỰ ĐỘNG lấy version của thư viện bạn đã cài để đồng bộ với Worker (Fix lỗi trắng trang)
      pdfjs.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.mjs`;

      // 3. Đọc file
      const arrayBuffer = await file.arrayBuffer();
      const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
      
      // Thêm try/catch riêng cho việc load file (đề phòng file có mật khẩu)
      let pdf;
      try {
        pdf = await loadingTask.promise;
      } catch {
        throw new Error("File PDF bị lỗi, hỏng hoặc có mật khẩu bảo vệ.");
      }

      let fullText = "";
      // 4. Duyệt qua từng trang
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        
        // Nối các đoạn text, xử lý khoảng trắng và xuống dòng
        const pageText = content.items
          .map((item) => {
            // Nếu item là chuỗi (có text), trả về text. Nếu là khoảng trắng/dấu cách thì bỏ qua
            if ("str" in item && item.str !== undefined) return item.str;
            return "";
          })
          .join(" ");
          
        fullText += pageText + "\n\n";
      }

      // 5. Kiểm tra xem có lấy được chữ không (đề phòng file PDF dạng ảnh scan)
      if (fullText.trim() === "") {
         throw new Error("File này là dạng ảnh quét (Scanned PDF), không có lớp văn bản. Vui lòng dùng công cụ OCR.");
      }

      setText(fullText.trim());
      
    } catch (err: unknown) {
      console.error("Lỗi bóc tách PDF:", err);
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra khi đọc file PDF.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = () => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const reset = () => {
    setText("");
    setFileName("");
    setError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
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
            <FileText size={18} className="text-cyan-500" /> Chuyển PDF sang Text
          </h1>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* CỘT TRÁI: UPLOAD */}
          <div className="space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col h-[500px]">
              <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center">
                <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Tải file lên</span>
                {fileName && (
                  <button onClick={reset} className="text-xs font-semibold text-rose-500 hover:underline flex items-center gap-1">
                    <X size={12} /> Xóa file
                  </button>
                )}
              </div>

              <div className="flex-1 p-6 flex flex-col items-center justify-center">
                {!fileName ? (
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full h-full border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                  >
                    <UploadCloud size={48} className="text-cyan-500 mb-4" />
                    <p className="text-base font-bold text-slate-700 dark:text-slate-300">Nhấn để chọn file PDF</p>
                    <p className="text-sm text-slate-500 mt-1">hoặc kéo thả file vào đây</p>
                    <p className="text-xs text-slate-400 mt-4">Hỗ trợ file .pdf (Tối đa 50MB)</p>
                  </div>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-center">
                    <div className="w-20 h-20 bg-cyan-50 dark:bg-cyan-500/10 rounded-2xl flex items-center justify-center mb-4">
                      <FileText size={40} className="text-cyan-500" />
                    </div>
                    <p className="font-bold text-slate-800 dark:text-slate-200 line-clamp-2 max-w-[250px]">{fileName}</p>
                    {isLoading ? (
                      <div className="flex items-center gap-2 text-cyan-600 font-medium mt-4">
                        <RefreshCw size={16} className="animate-spin" /> Đang bóc tách dữ liệu...
                      </div>
                    ) : (
                      <p className="text-sm text-emerald-500 font-medium mt-2 flex items-center gap-1">
                        <Check size={16} /> Trích xuất hoàn tất
                      </p>
                    )}
                  </div>
                )}
                
                <input 
                  type="file" 
                  accept="application/pdf" 
                  className="hidden" 
                  ref={fileInputRef} 
                  onChange={handleFileUpload} 
                />
              </div>
            </div>

            {error && (
              <div className="p-4 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 rounded-xl flex items-start gap-3 text-sm font-medium border border-rose-200 dark:border-rose-500/20">
                <AlertCircle size={18} className="shrink-0 mt-0.5" /> 
                <p>{error}</p>
              </div>
            )}
          </div>

          {/* CỘT PHẢI: KẾT QUẢ TEXT */}
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col h-[500px] relative">
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50 flex justify-between items-center">
              <span className="text-sm font-bold text-slate-700 dark:text-slate-300">Văn bản trích xuất</span>
              {text && (
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition"
                >
                  {copied ? <><Check size={14} className="text-emerald-500" /> Đã chép</> : <><Copy size={14} /> Copy toàn bộ</>}
                </button>
              )}
            </div>
            
            <div className="flex-1 p-0 overflow-hidden flex flex-col">
              {text ? (
                <textarea
                  value={text}
                  readOnly
                  className="flex-1 w-full p-6 resize-none focus:outline-none bg-transparent dark:text-white text-slate-800 text-base leading-relaxed"
                />
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-400 p-6 text-center">
                  <FileText size={64} className="mb-4 opacity-20" />
                  <p className="text-lg font-medium">Chưa có văn bản</p>
                  <p className="text-sm mt-2 max-w-xs">Tải file PDF của bạn lên để bắt đầu trích xuất văn bản.</p>
                </div>
              )}
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}