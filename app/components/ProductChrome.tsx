"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import { Crown, Gauge, X } from "lucide-react";

type QuotaSnap = {
  limit: number;
  used: number;
  remaining: number;
  unlimited: boolean;
};

type QuotaPayload = {
  signedIn: boolean;
  plan?: string;
  quota?: { aiTools: QuotaSnap; plagiarism: QuotaSnap };
};

type LimitDetail = {
  error?: string;
  code?: string;
  limit?: number | null;
  remaining?: number;
  upgradeUrl?: string;
};

function quotaLabel(name: string, snap?: QuotaSnap) {
  if (!snap) return "";
  if (snap.unlimited) return `${name} không giới hạn`;
  return `${name} còn ${snap.remaining}/${snap.limit}`;
}

export function ProductChrome() {
  const { isLoaded, isSignedIn } = useAuth();
  const [quota, setQuota] = useState<QuotaPayload | null>(null);
  const [notice, setNotice] = useState<LimitDetail | null>(null);

  const loadQuota = useCallback(async () => {
    if (!isSignedIn) {
      setQuota(null);
      return;
    }
    try {
      const res = await fetch("/api/account/quota", { cache: "no-store" });
      if (!res.ok) return;
      setQuota(await res.json());
    } catch {
      /* quota chip is optional if Redis is down */
    }
  }, [isSignedIn]);

  useEffect(() => {
    if (!isLoaded) return;
    let active = true;
    Promise.resolve().then(() => {
      if (active) void loadQuota();
    });
    return () => {
      active = false;
    };
  }, [isLoaded, loadQuota]);

  useEffect(() => {
    const orig = window.fetch.bind(window);
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const res = await orig(input, init);
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      const ours =
        url.includes("/api/") &&
        !url.includes("/api/account") &&
        !url.includes("/api/admin") &&
        !url.includes("/api/sepay");
      if (!ours) return res;
      if (res.status === 429) {
        const data = (await res.clone().json().catch(() => ({}))) as LimitDetail;
        setNotice(data);
      } else if (res.ok) {
        loadQuota();
      }
      return res;
    };
    return () => {
      window.fetch = orig;
    };
  }, [loadQuota]);

  const ai = quota?.quota?.aiTools;
  const showChip = Boolean(isSignedIn && ai);

  return (
    <>
      {showChip && ai && (
        <div className="fixed bottom-4 left-4 z-40 max-w-[calc(100vw-2rem)] flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 shadow-lg backdrop-blur px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
          <Gauge size={14} className="text-blue-600 shrink-0" />
          <Link href="/tai-khoan" className="hover:text-blue-600 dark:hover:text-blue-400">
            {ai.unlimited
              ? "Bạn dùng không giới hạn hôm nay."
              : `Bạn còn ${ai.remaining}/${ai.limit} lượt hôm nay.`}
            <span className="text-slate-400 font-medium">
              {" "}
              · {quotaLabel("Đạo văn", quota?.quota?.plagiarism)}
            </span>
          </Link>
          {quota?.plan === "free" && (
            <Link
              href="/nang-cap"
              className="inline-flex items-center gap-1 rounded-full bg-amber-500 text-white px-2.5 py-1"
            >
              <Crown size={12} /> Nâng cấp
            </Link>
          )}
        </div>
      )}

      {notice && (
        <div className="fixed bottom-20 left-4 z-50 w-[min(24rem,calc(100vw-2rem))] rounded-2xl border border-amber-200 dark:border-amber-500/30 bg-white dark:bg-slate-900 shadow-2xl p-4">
          <div className="flex items-start gap-3">
            <div className="flex-1">
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                {notice.code === "burst" ? "Bạn đang gửi quá nhanh" : "Đã chạm giới hạn hôm nay"}
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{notice.error}</p>
              <Link
                href={notice.upgradeUrl || "/nang-cap"}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-white text-xs font-bold px-3 py-2"
              >
                <Crown size={14} /> Nâng cấp để dùng nhiều hơn
              </Link>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Đóng"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
