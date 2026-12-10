import Link from "next/link";
import { Sparkles, User } from "lucide-react";
import { AuthButton } from "./components/AuthButton";
import { ToolsSection } from "./components/ToolsSection";
import { UpgradeOrBadge } from "./components/UpgradeOrBadge";

export default function Home() {
  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans selection:bg-blue-500/30">
      {/* HEADER (Kính mờ) */}
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-linear-to-tr from-blue-600 to-purple-600 flex items-center justify-center shadow-lg shadow-blue-500/20 text-white font-bold text-lg">
              S
            </div>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white tracking-tight hidden sm:block">
              Student Toolbox{" "}
              <span className="text-blue-600 dark:text-blue-500">247</span>
            </h1>
          </div>

          {/* NÚT NÂNG CẤP HOẶC BADGE GÓI HIỆN TẠI */}
          <div className="flex items-center gap-2.5 md:gap-3">
            <Link
              href="/tai-khoan"
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition"
            >
              <User size={14} /> Tài khoản
            </Link>
            <UpgradeOrBadge />
            <AuthButton />
          </div>
        </div>
      </header>

      {/* MAIN CONTENT */}
      <main className="max-w-6xl mx-auto px-4 md:px-6 pt-10 md:pt-16 pb-24">
        {/* HERO SECTION */}
        <div className="text-center max-w-3xl mx-auto mb-10 space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-500/10 text-blue-600 dark:text-blue-400 text-xs font-semibold tracking-wide uppercase border border-blue-200 dark:border-blue-500/20">
            <Sparkles size={14} /> Nền tảng học tập thế hệ mới
          </div>
          <h2 className="text-3xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight px-2">
            Tất cả công cụ học tập, <br className="hidden md:block" />
            <span className="text-transparent bg-clip-text bg-linear-to-r from-blue-600 via-purple-500 to-blue-600 dark:from-blue-400 dark:via-purple-400 dark:to-blue-400">
              trong một nơi duy nhất.
            </span>
          </h2>
          <p className="text-base md:text-lg text-slate-500 dark:text-slate-400 max-w-xl mx-auto px-4">
            Tối ưu hóa việc học tập với sức mạnh của Trí tuệ Nhân tạo. Nâng cấp tài khoản để mở khóa toàn bộ giới hạn.
          </p>
        </div>

        {/* TÌM KIẾM, LỌC & LƯỚI 12 CÔNG CỤ */}
        <ToolsSection />
      </main>
    </div>
  );
}