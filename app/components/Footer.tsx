"use client";

import { useState } from "react";
import Link from "next/link";
import { ShieldCheck, Scale, Mail, Star, Send, CheckCircle2, MessageSquareHeart } from "lucide-react";

export function Footer() {
  const currentYear = new Date().getFullYear();
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [feedback, setFeedback] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!feedback.trim() && rating === 0) || isSending) return;
    setIsSending(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, feedback }),
      });
      if (res.ok) {
        setSubmitted(true);
        setFeedback("");
      }
    } finally {
      setIsSending(false);
    }
  };

  return (
    <footer className="w-full border-t border-slate-200/60 dark:border-slate-800/60 bg-white dark:bg-[#09090b] mt-auto">
      <div className="max-w-6xl mx-auto px-4 md:px-6 py-10 md:py-12 grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
        {/* Cột trái: Logo & Bản quyền */}
        <div className="flex flex-col items-center md:items-start gap-3">
          <Link href="/" className="flex items-center gap-2">
            <img
              src="/logo.jpg"
              alt="Student Toolbox 247"
              className="w-8 h-8 rounded-lg object-cover shadow-sm border border-slate-200/70 dark:border-slate-800"
            />
            <span className="font-bold text-slate-900 dark:text-white tracking-tight">
              Student Toolbox <span className="text-blue-600 dark:text-blue-500">247</span>
            </span>
          </Link>
          <p className="text-sm text-slate-500 dark:text-slate-400 text-center md:text-left leading-relaxed">
            Nền tảng hỗ trợ học tập toàn diện cho sinh viên.
            <br />© {currentYear} Bản quyền được bảo lưu.
          </p>
        </div>

        {/* Cột giữa: Góp ý & Đánh giá */}
        <div className="w-full bg-slate-50/80 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          {submitted ? (
            <div className="py-4 flex flex-col items-center text-center gap-2">
              <CheckCircle2 size={28} className="text-emerald-500" />
              <p className="text-sm font-bold text-slate-800 dark:text-white">
                Cảm ơn bạn đã đánh giá {rating}★!
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Góp ý của bạn giúp chúng mình cải thiện tốt hơn mỗi ngày.
              </p>
              <button
                onClick={() => setSubmitted(false)}
                className="mt-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                Gửi thêm góp ý khác
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5">
                  <MessageSquareHeart size={15} className="text-rose-500" /> Góp ý & Đánh giá
                </span>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = star <= (hoverRating || rating);
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-0.5 transition-transform hover:scale-110"
                        aria-label={`Đánh giá ${star} sao`}
                      >
                        <Star
                          size={15}
                          className={
                            active
                              ? "fill-amber-400 text-amber-400"
                              : "text-slate-300 dark:text-slate-600"
                          }
                        />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  placeholder="Bạn thấy trang web thế nào?..."
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500"
                />
                <button
                  type="submit"
                  className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition flex items-center gap-1 shrink-0 shadow-sm"
                >
                  <Send size={13} /> Gửi
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Cột phải: Các liên kết */}
        <div className="flex flex-col items-center md:items-end gap-4">
          <div className="flex flex-wrap justify-center md:justify-end gap-x-6 gap-y-3 text-sm font-medium text-slate-600 dark:text-slate-400">
            <Link href="/chinh-sach-bao-mat" className="hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1.5 transition-colors">
              <ShieldCheck size={16} /> Bảo mật
            </Link>
            <Link href="/dieu-khoan-su-dung" className="hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1.5 transition-colors">
              <Scale size={16} /> Điều khoản
            </Link>
            <Link href="/lien-he" className="hover:text-blue-600 dark:hover:text-blue-400 flex items-center gap-1.5 transition-colors">
              <Mail size={16} /> Liên hệ
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <a href="https://github.com/nhathuy2345" target="_blank" rel="noreferrer" className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors" title="Github">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
              </svg>
            </a>
            <a href="https://www.facebook.com/nguyen.inh.nhat.huy.773868/" target="_blank" rel="noreferrer" className="p-2 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 transition-colors" title="Facebook">
              <svg viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
                <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.469h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.469h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
              </svg>
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
