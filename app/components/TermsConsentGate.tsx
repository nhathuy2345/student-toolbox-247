"use client";

import { useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { Loader2, ShieldCheck } from "lucide-react";

const CURRENT_TERMS_VERSION = "2026-12";

export function TermsConsentGate() {
  const { isLoaded, isSignedIn, user } = useUser();
  const [checked, setChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [acceptedLocally, setAcceptedLocally] = useState(false);

  if (!isLoaded || !isSignedIn || !user || acceptedLocally) {
    return null;
  }

  const savedVersion = user.publicMetadata?.termsVersion as string | undefined;
  if (savedVersion === CURRENT_TERMS_VERSION) {
    return null;
  }

  const handleConfirm = async () => {
    if (!checked) {
      setError("Vui lòng tích chọn đồng ý Điều khoản & Chính sách bảo mật.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/account/accept-terms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accepted: true, termsVersion: CURRENT_TERMS_VERSION }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(data.error || "Không thể lưu xác nhận.");
      }
      await user.reload();
      setAcceptedLocally(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Có lỗi xảy ra.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-7 border border-slate-200 dark:border-slate-800 shadow-2xl space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center shrink-0">
            <ShieldCheck size={22} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Xác nhận Điều khoản Sử dụng
            </h2>
            <p className="text-xs text-slate-500">Phiên bản {CURRENT_TERMS_VERSION}</p>
          </div>
        </div>

        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          Để tiếp tục sử dụng tài khoản và thanh toán nâng cấp gói trên Student Toolbox 247, vui lòng xác nhận đồng ý với các quy định của chúng tôi:
        </p>

        <label className="flex items-start gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 cursor-pointer">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => {
              setChecked(e.target.checked);
              if (e.target.checked) setError("");
            }}
            className="mt-1 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
            Tôi đã đọc và đồng ý với{" "}
            <Link href="/dieu-khoan-su-dung" target="_blank" className="text-blue-600 font-semibold hover:underline">
              Điều khoản sử dụng
            </Link>{" "}
            và{" "}
            <Link href="/chinh-sach-bao-mat" target="_blank" className="text-blue-600 font-semibold hover:underline">
              Chính sách bảo mật
            </Link>{" "}
            (v{CURRENT_TERMS_VERSION}).
          </span>
        </label>

        {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}

        <button
          type="button"
          onClick={handleConfirm}
          disabled={!checked || submitting}
          className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-bold transition flex items-center justify-center gap-2 cursor-pointer"
        >
          {submitting ? <Loader2 size={16} className="animate-spin" /> : null}
          {submitting ? "Đang lưu xác nhận..." : "Đồng ý & Tiếp tục"}
        </button>
      </div>
    </div>
  );
}
