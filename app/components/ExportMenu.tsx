"use client";

import { useState } from "react";
import { Check, Copy, FileDown, FileText, Printer } from "lucide-react";
import { copyText, downloadDocx, downloadMarkdown, printPdf } from "@/lib/export-client";

export function ExportMenu({
  title,
  content,
  compact = false,
}: {
  title: string;
  content: string;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  if (!content.trim()) return null;

  const runCopy = async () => {
    await copyText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const item = compact
    ? "px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition inline-flex items-center gap-1"
    : "px-3 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition inline-flex items-center gap-1.5";

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button type="button" onClick={runCopy} className={item}>
        {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
        {copied ? "Đã chép" : "Copy"}
      </button>
      <button type="button" onClick={() => downloadMarkdown(title, content)} className={item}>
        <FileText size={14} /> Markdown
      </button>
      <button type="button" onClick={() => downloadDocx(title, content)} className={item}>
        <FileDown size={14} /> DOCX
      </button>
      <button type="button" onClick={() => printPdf(title, content)} className={item}>
        <Printer size={14} /> PDF
      </button>
    </div>
  );
}
