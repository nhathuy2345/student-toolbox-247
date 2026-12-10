"use client";

import { useState } from "react";
import { Check, Copy, FileDown, FileText, Printer } from "lucide-react";

interface ExportResultBarProps {
  content: string;
  filename?: string;
  title?: string;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function ExportResultBar({
  content,
  filename = "student-toolbox-result",
  title = "Kết quả từ Student Toolbox 247",
}: ExportResultBarProps) {
  const [copied, setCopied] = useState(false);

  if (!content) return null;

  const handleCopy = async () => {
    await navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportMarkdown = () => {
    const md = `# ${title}\n\n${content}\n`;
    downloadBlob(new Blob([md], { type: "text/markdown;charset=utf-8" }), `${filename}.md`);
  };

  const handleExportWord = () => {
    const htmlBody = escapeHtml(content).replace(/\n/g, "<br/>");
    const wordHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<style>body{font-family:Calibri,Arial,sans-serif;font-size:12pt;line-height:1.6;color:#1e293b;margin:24pt;}h1{font-size:16pt;color:#0f172a;border-bottom:1px solid #cbd5e1;padding-bottom:6pt;}</style>
</head>
<body><h1>${escapeHtml(title)}</h1><div>${htmlBody}</div></body>
</html>`;
    downloadBlob(new Blob(["\ufeff", wordHtml], { type: "application/msword" }), `${filename}.doc`);
  };

  const handleExportPdf = () => {
    const win = window.open("", "_blank", "width=820,height=900");
    if (!win) return;
    const htmlBody = escapeHtml(content).replace(/\n/g, "<br/>");
    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(title)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; padding: 36px; line-height: 1.7; color: #0f172a; max-width: 780px; margin: 0 auto; }
    h1 { font-size: 20px; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; margin-bottom: 20px; }
    .meta { font-size: 12px; color: #64748b; margin-bottom: 20px; }
    .content { font-size: 14px; white-space: pre-wrap; word-break: break-word; }
    @media print { body { padding: 12px; } }
  </style>
</head>
<body>
  <h1>${escapeHtml(title)}</h1>
  <div class="meta">Xuất từ Student Toolbox 247 • ${new Date().toLocaleString("vi-VN")}</div>
  <div class="content">${htmlBody}</div>
  <script>window.onload = function() { window.print(); };</script>
</body>
</html>`);
    win.document.close();
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={handleCopy}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
      >
        {copied ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
        {copied ? "Đã chép" : "Copy"}
      </button>
      <button
        type="button"
        onClick={handleExportMarkdown}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 transition cursor-pointer"
      >
        <FileText size={13} /> .MD
      </button>
      <button
        type="button"
        onClick={handleExportWord}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 dark:bg-blue-950/40 hover:bg-blue-100 dark:hover:bg-blue-900/50 text-xs font-semibold text-blue-700 dark:text-blue-300 transition cursor-pointer"
      >
        <FileDown size={13} /> Word
      </button>
      <button
        type="button"
        onClick={handleExportPdf}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-xs font-semibold text-rose-700 dark:text-rose-300 transition cursor-pointer"
      >
        <Printer size={13} /> PDF
      </button>
    </div>
  );
}
