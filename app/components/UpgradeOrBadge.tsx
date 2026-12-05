"use client";

import { useUser } from "@clerk/nextjs";
import { Crown, Sparkles } from "lucide-react";
import Link from "next/link";

export function UpgradeOrBadge() {
  const { user, isLoaded } = useUser();

  // Tránh nhấp nháy nút Nâng cấp khi Clerk đang tải thông tin user
  if (!isLoaded) {
    return <div className="w-24 h-9 rounded-full bg-slate-200/50 dark:bg-slate-800/50 animate-pulse" />;
  }

  const plan = (user?.publicMetadata?.plan as string) || "free";

  if (plan === "lifetime") {
    return (
      <Link
        href="/nang-cap"
        title="Gói Vĩnh Viễn đang hoạt động"
        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-extrabold tracking-wide shadow-sm"
      >
        <Crown size={15} />
        <span>VĨNH VIỄN</span>
      </Link>
    );
  }

  if (plan === "premium") {
    return (
      <Link
        href="/nang-cap"
        title="Gói Premium đang hoạt động"
        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-xs font-extrabold tracking-wide shadow-sm"
      >
        <Crown size={15} />
        <span>PREMIUM</span>
      </Link>
    );
  }

  if (plan === "pro") {
    return (
      <Link
        href="/nang-cap"
        title="Gói Pro đang hoạt động"
        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-linear-to-r from-blue-600/15 to-purple-600/15 text-blue-600 dark:text-blue-400 border border-blue-500/30 text-xs font-extrabold tracking-wide shadow-sm"
      >
        <Sparkles size={15} />
        <span>PRO</span>
      </Link>
    );
  }

  // Mặc định gói Free (hoặc chưa đăng nhập): Giữ nguyên nút Nâng cấp Pro cũ
  return (
    <Link
      href="/nang-cap"
      className="flex items-center gap-2 px-4 py-2 rounded-full bg-linear-to-r from-amber-400 to-orange-500 text-white text-sm font-bold shadow-lg shadow-orange-500/20 hover:scale-105 transition-transform"
    >
      <Crown size={16} />
      <span className="hidden sm:inline">Nâng cấp Pro</span>
      <span className="sm:hidden">Pro</span>
    </Link>
  );
}