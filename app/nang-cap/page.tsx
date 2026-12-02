"use client";

import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { ArrowLeft, Check, Crown, Zap, Shield, Sparkles, Calendar } from "lucide-react";

const plans = [
  {
    id: "free",
    name: "Cơ bản",
    price: "0",
    description: "Dành cho sinh viên mới bắt đầu trải nghiệm.",
    icon: Shield,
    color: "text-slate-600",
    bg: "bg-slate-50",
    features: [
      "5 lượt dùng công cụ AI / ngày",
      "3 lượt kiểm tra đạo văn / ngày",
      "Tạo Flashcard cơ bản",
      "Hỗ trợ qua Email",
    ],
    buttonText: "Gói mặc định",
    buttonStyle: "bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed",
  },
  {
    id: "pro",
    name: "Pro (Sinh viên)",
    price: "30.000",
    description: "Lựa chọn hoàn hảo cho học tập và nghiên cứu.",
    icon: Zap,
    color: "text-blue-600",
    bg: "bg-blue-50 dark:bg-blue-500/10",
    features: [
      "100 lượt dùng công cụ AI / ngày",
      "20 lượt kiểm tra đạo văn / ngày",
      "Tạo Quiz không giới hạn",
      "Xử lý file Word/PDF dung lượng lớn",
      "Hỗ trợ ưu tiên",
    ],
    buttonText: "Nâng cấp lên Pro",
    buttonStyle: "bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/30",
    popular: true,
  },
  {
    id: "premium",
    name: "Premium",
    price: "99.000",
    description: "Sức mạnh tối đa, không giới hạn mọi tính năng.",
    icon: Crown,
    color: "text-amber-500",
    bg: "bg-amber-50 dark:bg-amber-500/10",
    features: [
      "Không giới hạn mọi công cụ AI",
      "Không giới hạn kiểm tra đạo văn",
      "Xử lý văn bản siêu dài",
      "Hỗ trợ 24/7",
    ],
    buttonText: "Mua gói Premium",
    buttonStyle: "bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:scale-105",
  },
];

function formatDate(dateStr?: string) {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  if (Number.isNaN(date.getTime())) return dateStr;
  return date.toLocaleDateString("vi-VN");
}

export default function PricingPage() {
  const { user, isLoaded } = useUser();

  const currentPlanId = isLoaded
    ? ((user?.publicMetadata?.plan as string) || "free")
    : "free";
  const startDate = user?.publicMetadata?.startDate as string | undefined;
  const endDate = user?.publicMetadata?.endDate as string | undefined;

  const activePlan = plans.find((p) => p.id === currentPlanId) || plans[0];
  const ActiveIcon = activePlan.icon;

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans pb-20">
      <header className="sticky top-0 z-50 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/60 dark:bg-[#09090b]/60 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center gap-4">
          <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
            <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
          </Link>
          <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Sparkles size={18} className="text-amber-500" />
            {currentPlanId === "free" ? "Nâng cấp tài khoản" : "Gói dịch vụ của bạn"}
          </h1>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 md:px-6 pt-16">
        {/* KHUNG HIỂN THỊ GÓI PRO / PREMIUM ĐANG SỬ DỤNG */}
        {isLoaded && currentPlanId !== "free" && (
          <div className="max-w-3xl mx-auto mb-14 bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-blue-500/30 shadow-xl shadow-blue-500/5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${activePlan.bg} ${activePlan.color}`}>
                  <ActiveIcon size={24} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                      Gói {activePlan.name}
                    </h2>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      Đang hoạt động
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                    {activePlan.description}
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:items-end gap-1 text-sm text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 px-4 py-3 rounded-2xl">
                <div className="flex items-center gap-2">
                  <Calendar size={15} className="text-blue-500" />
                  <span>
                    Ngày đăng ký:{" "}
                    <strong>{formatDate(startDate) || (user?.updatedAt ? new Date(user.updatedAt).toLocaleDateString("vi-VN") : "Hôm nay")}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar size={15} className="text-amber-500" />
                  <span>
                    Hạn sử dụng:{" "}
                    <strong>{formatDate(endDate) || "Không giới hạn"}</strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-5">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
                Chức năng & Quyền lợi đang mở khóa
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activePlan.features.map((feature, idx) => (
                  <div key={idx} className="flex items-center gap-2.5">
                    <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center shrink-0">
                      <Check size={12} className="text-emerald-600 dark:text-emerald-400" strokeWidth={3} />
                    </div>
                    <span className="text-sm text-slate-700 dark:text-slate-200 font-medium">{feature}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="text-center max-w-2xl mx-auto mb-16">
          <h2 className="text-3xl md:text-5xl font-extrabold text-slate-900 dark:text-white mb-4 tracking-tight">
            Mở khóa toàn bộ sức mạnh <br className="hidden md:block"/> của <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600">Student Toolbox</span>
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-lg">
            Nâng cấp để có thêm nhiều lượt sử dụng AI, xử lý tài liệu không giới hạn và trải nghiệm tốc độ vượt trội.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-center">
          {plans.map((plan) => {
            const Icon = plan.icon;
            const isCurrent = plan.id === currentPlanId;
            const isDowngrade = currentPlanId === "premium" && plan.id !== "premium" || currentPlanId === "pro" && plan.id === "free";

            return (
              <div 
                key={plan.id}
                className={`relative bg-white dark:bg-slate-900 rounded-3xl p-8 border transition-all duration-300 ${
                  plan.popular 
                    ? "border-blue-500 shadow-2xl shadow-blue-500/10 scale-105 z-10" 
                    : "border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-lg"
                }`}
              >
                {plan.popular && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-blue-600 to-purple-600 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg">
                    Phổ biến nhất
                  </div>
                )}

                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 ${plan.bg} ${plan.color}`}>
                  <Icon size={28} />
                </div>

                <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">{plan.name}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 min-h-[40px]">{plan.description}</p>

                <div className="flex items-end gap-1 mb-8">
                  <span className="text-4xl font-extrabold text-slate-900 dark:text-white">{plan.price}</span>
                  <span className="text-slate-500 font-medium mb-1">đ / tháng</span>
                </div>

                <button 
                  disabled={isCurrent || isDowngrade}
                  className={`w-full py-4 rounded-xl font-bold transition-all mb-8 ${
                    isCurrent || isDowngrade
                      ? "bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed"
                      : plan.buttonStyle
                  }`}
                  onClick={() => alert("Tính năng thanh toán tự động (Stripe/VNPay) đang được phát triển!")}
                >
                  {isCurrent ? "Gói hiện tại" : isDowngrade ? "Đã bao gồm" : plan.buttonText}
                </button>

                <div className="space-y-4">
                  {plan.features.map((feature, idx) => (
                    <div key={idx} className="flex items-start gap-3">
                      <div className="w-5 h-5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 flex items-center justify-center shrink-0 mt-0.5">
                        <Check size={12} className="text-emerald-600 dark:text-emerald-400" strokeWidth={3} />
                      </div>
                      <span className="text-sm text-slate-600 dark:text-slate-300 font-medium">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}