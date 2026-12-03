"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useUser, SignUpButton } from "@clerk/nextjs";
import { Sparkles, X, ArrowRight } from "lucide-react";
import Link from "next/link";

const DISMISS_KEY = "st_promo_banner_dismissed_v1";
const DISMISS_EVENT = "st-promo-banner-dismissed";

const subscribeToDismissal = (onStoreChange: () => void) => {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(DISMISS_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(DISMISS_EVENT, onStoreChange);
  };
};

const getDismissedSnapshot = () => localStorage.getItem(DISMISS_KEY) === "true";
const getServerDismissedSnapshot = () => true;

export function PromoBanner() {
  const { user, isLoaded } = useUser();
  const dismissed = useSyncExternalStore(
    subscribeToDismissal,
    getDismissedSnapshot,
    getServerDismissedSnapshot
  );

  // Tự động kích hoạt gói Pro 1 tháng cho tài khoản mới chưa từng nhận ưu đãi
  useEffect(() => {
    if (!isLoaded || !user) return;
    const metadata = user.publicMetadata || {};
    if (metadata.proTrialClaimed || metadata.plan === "pro" || metadata.plan === "premium") {
      return;
    }

    let cancelled = false;
    const claimTrial = async () => {
      try {
        const res = await fetch("/api/claim-pro-trial", { method: "POST" });
        if (res.ok && !cancelled) {
          await user.reload();
        }
      } catch {
        // Bỏ qua lỗi mạng tạm thời
      }
    };
    claimTrial();

    return () => {
      cancelled = true;
    };
  }, [isLoaded, user]);

  if (!isLoaded || dismissed) return null;

  const plan = (user?.publicMetadata?.plan as string) || "free";
  // Ẩn banner nếu người dùng đã có gói Pro hoặc Premium
  if (user && (plan === "pro" || plan === "premium")) return null;

  const handleDismiss = () => {
    localStorage.setItem(DISMISS_KEY, "true");
    window.dispatchEvent(new Event(DISMISS_EVENT));
  };

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-1/2 sm:-translate-x-1/2 sm:w-auto sm:max-w-2xl z-50 animate-in fade-in slide-in-from-bottom-4 duration-300">
      <div className="relative flex items-center justify-between gap-3 px-4 py-3 sm:px-5 sm:py-3.5 rounded-2xl bg-linear-to-r from-violet-600 via-indigo-600 to-blue-600 text-white shadow-2xl shadow-indigo-500/30 border border-white/15 backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
            <Sparkles size={18} className="text-amber-300" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-bold leading-snug">
              Ưu đãi thành viên mới: Đăng ký tài khoản lần đầu nhận ngay{" "}
              <span className="text-amber-300 underline decoration-amber-300/60 underline-offset-2">
                1 tháng sử dụng gói Pro
              </span>
              !
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!user ? (
            <SignUpButton mode="modal">
              <button className="px-3.5 py-1.5 rounded-xl bg-white text-indigo-700 hover:bg-amber-50 text-xs font-extrabold transition flex items-center gap-1 shadow-sm cursor-pointer">
                Nhận ngay <ArrowRight size={13} />
              </button>
            </SignUpButton>
          ) : (
            <Link
              href="/nang-cap"
              className="px-3.5 py-1.5 rounded-xl bg-white text-indigo-700 hover:bg-amber-50 text-xs font-extrabold transition flex items-center gap-1 shadow-sm"
            >
              Xem gói Pro <ArrowRight size={13} />
            </Link>
          )}

          <button
            onClick={handleDismiss}
            aria-label="Đóng thông báo"
            className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/15 transition"
          >
            <X size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
