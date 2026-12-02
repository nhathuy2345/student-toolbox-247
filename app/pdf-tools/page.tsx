"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, FileStack, UploadCloud, X, Download, Scissors, Combine, AlertCircle } from "lucide-react";

export default function PDFTools() {
  const [activeTab, setActiveTab] = useState<"merge" | "split">("merge");
  
  // State cho Merge
  const [mergeFiles, setMergeFiles] = useState<File[]>([]);
  
  // State cho Split
  const [splitFile, setSplitFile] = useState<File | null>(null);
  const [pageRange, setPageRange] = useState("");
  
  // State chung
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState("");
  const [downloadUrl, setDownloadUrl] = useState<string | null>(null);

  // --- XỬ LÝ GỘP PDF ---
  const handleMerge = async () => {
    if (mergeFiles.length < 2) {
      setError("Vui lòng chọn ít nhất 2 file PDF để gộp.");
      return;
    }
    setIsProcessing(true);
    setError("");
    setDownloadUrl(null);

    try {
      const { PDFDocument } = await import("pdf-lib");
      const mergedPdf = await PDFDocument.create();

      for (const file of mergeFiles) {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await PDFDocument.load(arrayBuffer);
        const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
        copiedPages.forEach((page) => mergedPdf.addPage(page));
      }

      const pdfBytes = await mergedPdf.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
      setDownloadUrl(URL.createObjectURL(blob));
    } catch {
      setError("Lỗi khi gộp file. Hãy chắc chắn các file không bị khóa mật khẩu.");
    } finally {
      setIsProcessing(false);
    }
  };

  // --- XỬ LÝ TÁCH PDF ---
  const handleSplit = async () => {
    if (!splitFile) {
      setError("Vui lòng chọn file PDF cần tách.");
      return;
    }
    if (!pageRange.trim()) {
      setError("Vui lòng nhập khoảng trang cần tách (VD: 1-3, 5).");
      return;
    }

    setIsProcessing(true);
    setError("");
    setDownloadUrl(null);

    try {
      const { PDFDocument } = await import("pdf-lib");
      const arrayBuffer = await splitFile.arrayBuffer();
      const pdf = await PDFDocument.load(arrayBuffer);
      const totalPages = pdf.getPageCount();

      // Phân tích chuỗi khoảng trang (VD: "1-3, 5" -> [0, 1, 2, 4])
      const pageIndices: number[] = [];
      const parts = pageRange.split(",");
      
      for (const part of parts) {
        const trimmed = part.trim();
        if (trimmed.includes("-")) {
          const [start, end] = trimmed.split("-").map(Number);
          if (start && end && start <= end) {
            for (let i = start; i <= end; i++) {
              if (i >= 1 && i <= totalPages) pageIndices.push(i - 1);
            }
          }
        } else {
          const num = Number(trimmed);
          if (num >= 1 && num <= totalPages) pageIndices.push(num - 1);
        }
      }

      if (pageIndices.length === 0) {
        throw new Error(`File chỉ có ${totalPages} trang. Vui lòng nhập số trang hợp lệ.`);
      }

      const newPdf = await PDFDocument.create();
      const copiedPages = await newPdf.copyPages(pdf, pageIndices);
      copiedPages.forEach((page) => newPdf.addPage(page));

      const pdfBytes = await newPdf.save();
      const blob = new Blob([new Uint8Array(pdfBytes)], { type: "application/pdf" });
      setDownloadUrl(URL.createObjectURL(blob));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Lỗi khi tách file. Hãy kiểm tra lại định dạng file.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans pb-20">
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center gap-4">
          <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
            <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
          </Link>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileStack size={18} className="text-orange-500" /> Gộp & Tách File PDF
          </h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 pt-8">
        
        {/* TABS */}
        <div className="flex gap-2 p-1 bg-slate-200/50 dark:bg-slate-900 rounded-xl mb-8 max-w-md mx-auto">
          <button
            onClick={() => { setActiveTab("merge"); setError(""); setDownloadUrl(null); }}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-bold transition ${
              activeTab === "merge" ? "bg-white dark:bg-slate-800 text-orange-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <Combine size={18} /> Gộp File
          </button>
          <button
            onClick={() => { setActiveTab("split"); setError(""); setDownloadUrl(null); }}
            className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-lg text-sm font-bold transition ${
              activeTab === "split" ? "bg-white dark:bg-slate-800 text-orange-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
            }`}
          >
            <Scissors size={18} /> Tách File
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-slate-200 dark:border-slate-800 shadow-sm">

          {/* ================= GIAO DIỆN GỘP ================= */}
          {activeTab === "merge" && (
            <div className="space-y-6 animate-in fade-in">
              <div className="text-center">
                <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Gộp nhiều PDF thành 1</h2>
                <p className="text-sm text-slate-500">Tải lên các file PDF của bạn, chúng tôi sẽ ghép chúng lại theo thứ tự.</p>
              </div>

              <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 flex flex-col items-center justify-center">
                <input 
                  type="file" multiple accept=".pdf" 
                  onChange={(e) => {
                    if (e.target.files) setMergeFiles(Array.from(e.target.files));
                  }}
                  className="hidden" id="merge-upload"
                />
                <label htmlFor="merge-upload" className="cursor-pointer flex flex-col items-center">
                  <UploadCloud size={40} className="text-orange-500 mb-3" />
                  <span className="font-semibold text-slate-700 dark:text-slate-300">Nhấn để chọn file (Chọn được nhiều file)</span>
                </label>
              </div>

              {/* Danh sách file đã chọn */}
              {mergeFiles.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">Đã chọn {mergeFiles.length} file:</p>
                  {mergeFiles.map((f, i) => (
                    <div key={i} className="flex justify-between items-center p-3 bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-100 dark:border-slate-800 text-sm">
                      <span className="truncate max-w-[80%] font-medium text-slate-700 dark:text-slate-300">{f.name}</span>
                      <button onClick={() => setMergeFiles(mergeFiles.filter((_, idx) => idx !== i))} className="text-rose-500 hover:text-rose-600"><X size={16}/></button>
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={handleMerge}
                disabled={isProcessing || mergeFiles.length < 2}
                className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold transition-all disabled:opacity-50"
              >
                {isProcessing ? "Đang xử lý..." : "Gộp File PDF"}
              </button>
            </div>
          )}

          {/* ================= GIAO DIỆN TÁCH ================= */}
          {activeTab === "split" && (
            <div className="space-y-6 animate-in fade-in">
              <div className="text-center">
                <h2 className="text-xl font-bold text-slate-800 dark:text-white mb-2">Tách trang từ file PDF</h2>
                <p className="text-sm text-slate-500">Lấy ra các trang bạn cần từ một file PDF lớn.</p>
              </div>

              <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 flex flex-col items-center justify-center relative">
                <input 
                  type="file" accept=".pdf" 
                  onChange={(e) => {
                    if (e.target.files) setSplitFile(e.target.files[0]);
                  }}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                {splitFile ? (
                  <div className="text-center">
                    <FileStack size={40} className="text-emerald-500 mx-auto mb-3" />
                    <span className="font-bold text-slate-800 dark:text-white">{splitFile.name}</span>
                    <p className="text-xs text-slate-500 mt-1">Nhấn để chọn file khác</p>
                  </div>
                ) : (
                  <div className="text-center pointer-events-none">
                    <UploadCloud size={40} className="text-orange-500 mx-auto mb-3" />
                    <span className="font-semibold text-slate-700 dark:text-slate-300">Nhấn để chọn file PDF</span>
                  </div>
                )}
              </div>

              {splitFile && (
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Nhập trang cần tách:</label>
                  <input 
                    type="text" 
                    value={pageRange}
                    onChange={(e) => setPageRange(e.target.value)}
                    placeholder="VD: 1-3, 5, 8-10 (Lấy trang 1 đến 3, trang 5, trang 8 đến 10)"
                    className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-500/50 text-slate-800 dark:text-white"
                  />
                  <p className="text-xs text-slate-500">* Dấu phẩy để ngăn cách các trang, dấu gạch ngang để chỉ khoảng.</p>
                </div>
              )}

              <button
                onClick={handleSplit}
                disabled={isProcessing || !splitFile || !pageRange.trim()}
                className="w-full py-3 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold transition-all disabled:opacity-50"
              >
                {isProcessing ? "Đang xử lý..." : "Tách File PDF"}
              </button>
            </div>
          )}

          {/* THÔNG BÁO LỖI */}
          {error && (
            <div className="mt-6 p-4 bg-rose-50 text-rose-600 rounded-xl flex items-center gap-2 border border-rose-200 text-sm font-medium">
              <AlertCircle size={18} /> {error}
            </div>
          )}

          {/* NÚT TẢI XUỐNG */}
          {downloadUrl && (
            <div className="mt-6 p-6 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-2xl text-center animate-in slide-in-from-bottom-4">
              <p className="font-bold text-emerald-700 dark:text-emerald-400 mb-3">Xử lý thành công! File của bạn đã sẵn sàng.</p>
              <a 
                href={downloadUrl} 
                download={activeTab === "merge" ? "TaiLieu_Gop.pdf" : "TaiLieu_Tach.pdf"}
                className="inline-flex items-center gap-2 px-6 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/20 transition"
              >
                <Download size={18} /> Tải File Xuống
              </a>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}