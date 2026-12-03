"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { AdminAuthGate } from "@/app/components/AdminAuthGate";
import { ArrowLeft, MessageSquareHeart, Star, RefreshCw, AlertCircle, User, Clock } from "lucide-react";

interface FeedbackItem {
  id: string;
  rating: number;
  feedback: string;
  userEmail: string;
  createdAt: string;
}

export default function AdminFeedbackPage() {
  return (
    <AdminAuthGate>
      <AdminFeedbackContent />
    </AdminAuthGate>
  );
}

function AdminFeedbackContent() {
  const [feedbacks, setFeedbacks] = useState<FeedbackItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchFeedbacks = useCallback(async () => {
    const res = await fetch("/api/feedback");
    const data: { error?: string; feedbacks?: FeedbackItem[] } = await res.json();
    if (!res.ok) throw new Error(data.error || "Không thể tải danh sách góp ý");
    return data.feedbacks || [];
  }, []);

  const refreshFeedbacks = () => {
    setIsLoading(true);
    setError("");
    fetchFeedbacks()
      .then(setFeedbacks)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Lỗi tải dữ liệu"))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    let cancelled = false;
    fetchFeedbacks()
      .then((data) => {
        if (!cancelled) setFeedbacks(data);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Lỗi tải dữ liệu");
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [fetchFeedbacks]);

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans pb-16">
      <header className="sticky top-0 z-40 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
              <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
            </Link>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <MessageSquareHeart size={18} className="text-rose-500" /> Quản lý Góp ý & Đánh giá
            </h1>
          </div>

          <button
            onClick={refreshFeedbacks}
            disabled={isLoading}
            className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition flex items-center gap-1.5"
          >
            <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} /> Làm mới
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-6 pt-8">
        {error ? (
          <div className="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-sm flex items-center gap-2">
            <AlertCircle size={18} /> {error}
          </div>
        ) : isLoading ? (
          <div className="text-center py-20 text-slate-400 text-sm">Đang tải danh sách góp ý...</div>
        ) : feedbacks.length === 0 ? (
          <div className="text-center py-20 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800">
            <MessageSquareHeart size={48} className="mx-auto text-slate-300 dark:text-slate-700 mb-3" />
            <p className="text-base font-bold text-slate-700 dark:text-slate-300">Chưa có góp ý nào</p>
            <p className="text-xs text-slate-400 mt-1">Các đánh giá từ Footer sẽ hiển thị tại đây.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {feedbacks.map((item) => (
              <div
                key={item.id}
                className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        size={15}
                        className={
                          star <= item.rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-200 dark:text-slate-700"
                        }
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-400">
                    <span className="flex items-center gap-1">
                      <User size={13} /> {item.userEmail}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={13} /> {new Date(item.createdAt).toLocaleString("vi-VN")}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                  {item.feedback}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
