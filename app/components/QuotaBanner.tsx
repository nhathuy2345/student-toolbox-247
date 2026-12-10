"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Crown, Sparkles, AlertTriangle } from "lucide-react";

interface QuotaData {
  authenticated: boolean;
  plan: "free" | "pro" | "premium" | "lifetime";
  planName: string;
  aiTools: { used: number; limit: number; remaining: number };
  plagiarism: { used: number; limit: number; remaining: number };
}

interface QuotaBannerProps {
  toolType?: "aiTools" | "plagiarism";
  refreshKey?: number;
  rateLimitError?: string;
}

export function QuotaBanner({
  toolType = "aiTools",
  refreshKey = 0,
  rateLimitError,
}: QuotaBannerProps) {
  const [quota, setQuota] = useState<QuotaData | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/quota", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<QuotaData>) : null))
      .then((data) => {
        if (active && data) setQuota(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const isRateLimited =
    Boolean(rateLimitError) &&
    (rateLimitError!.includes("hết lượt") ||
      rateLimitError!.includes("quá nhanh") ||
      rateLimitError!.includes("429"));

  if (!quota && !isRateLimited) return null;

  const bucket = quota ? quota[toolType] : null;
  const isUnlimited = quota?.plan === "lifetime" || (bucket && bucket.limit >= 99999);

  return (
    <div className="mb-6 space-y-3">
      {quota && bucket && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xs text-xs">
          <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
            <Sparkles size={15} className="text-blue-500 shrink-0" />
            {isUnlimited ? (
              <span>
                Bạn đang dùng <strong>{quota.planName}</strong> — Không giới hạn lượt hôm nay.
              </span>
            ) : (
              <span>
                Bạn còn{" "}
                <strong className={bucket.remaining <= 1 ? "text-rose-600 dark:text-rose-400" : "text-blue-600 dark:text-blue-400"}>
                  {bucket.remaining}/{bucket.limit}
                </strong>{" "}
                lượt hôm nay ({quota.planName}).
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {quota.authenticated && (
              <Link
                href="/tai-khoan"
                className="font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 transition"
              >
                Tài khoản &amp; Lịch sử
              </Link>
            )}
            {quota.plan === "free" && (
              <Link
                href="/nang-cap"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-linear-to-r from-amber-500 to-orange-500 text-white font-bold shadow-xs hover:opacity-90 transition"
              >
                <Crown size={12} /> Nâng cấp để dùng không giới hạn
              </Link>
            )}
          </div>
        </div>
      )}

      {isRateLimited && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-sm text-amber-900 dark:text-amber-200">
          <div className="flex items-center gap-2.5">
            <AlertTriangle size={18} className="text-amber-600 dark:text-amber-400 shrink-0" />
            <div>
              <p className="font-semibold">{rateLimitError}</p>
              <p className="text-xs opacity-85">
                Nâng cấp lên gói Pro (30.000đ/tháng) hoặc Vĩnh Viễn để mở khóa giới hạn ngay lập tức.
              </p>
            </div>
          </div>
          <Link
            href="/nang-cap"
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition shrink-0 flex items-center gap-1.5"
          >
            <Crown size={14} /> Nâng cấp ngay
          </Link>
        </div>
      )}
    </div>
  );
}
