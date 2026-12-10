"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useUser } from "@clerk/nextjs";
import {
  ArrowLeft,
  Check,
  Crown,
  Zap,
  Shield,
  Sparkles,
  Calendar,
  X,
  Copy,
  CheckCircle2,
  Loader2,
  QrCode,
} from "lucide-react";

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
      "5 lượt tạo CV bằng AI / ngày",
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
      "100 lượt tạo CV bằng AI / ngày",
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
    description: "Giới hạn cực cao mỗi ngày cho học tập & công việc chuyên sâu.",
    icon: Crown,
    color: "text-amber-500",
    bg: "bg-amber-50 dark:bg-amber-500/10",
    features: [
      "500 lượt dùng mọi công cụ AI/ngày",
      "500 lượt tạo CV bằng AI/ngày",
      "100 lượt kiểm tra đạo văn/ngày",
      "Xử lý văn bản siêu dài",
      "Hỗ trợ 24/7",
    ],
    buttonText: "Mua gói Premium",
    buttonStyle: "bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:scale-105",
  },
  {
    id: "lifetime",
    name: "Vĩnh Viễn",
    price: "199.000",
    period: "đ / trọn đời",
    description: "Thanh toán 1 lần duy nhất, sử dụng không giới hạn mãi mãi.",
    icon: Crown,
    color: "text-emerald-500",
    bg: "bg-emerald-50 dark:bg-emerald-500/10",
    features: [
      "Trả 1 lần dùng mãi mãi",
      "Không giới hạn mọi công cụ AI & Viết lách",
      "Không giới hạn lượt tạo CV & kiểm tra đạo văn",
      "Cập nhật tính năng mới trọn đời",
      "Hỗ trợ ưu tiên 24/7",
    ],
    buttonText: "Mua gói Vĩnh Viễn",
    buttonStyle: "bg-gradient-to-r from-emerald-500 to-teal-600 text-white hover:opacity-90 hover:scale-105 shadow-lg shadow-emerald-500/25",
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

  const [creatingOrder, setCreatingOrder] = useState<string | null>(null);
  const [paymentOrder, setPaymentOrder] = useState<{
    orderCode: string;
    planId: "pro" | "premium" | "lifetime";
    amount: number;
    bankCode: string;
    accountNumber: string;
    accountName: string;
    qrUrl: string;
  } | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<
    "pending" | "paid" | "failed" | "expired" | "refunded"
  >("pending");
  const [copiedField, setCopiedField] = useState<string | null>(null);

  useEffect(() => {
    if (!paymentOrder || paymentStatus !== "pending") return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/sepay/status?orderCode=${encodeURIComponent(paymentOrder.orderCode)}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.status === "paid") {
          setPaymentStatus("paid");
          await user?.reload();
        } else if (data.status === "failed" || data.status === "expired" || data.status === "refunded") {
          setPaymentStatus(data.status);
        }
      } catch {
        // ignore transient polling errors
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [paymentOrder, paymentStatus, user]);

  const handleBuyPlan = async (planId: "pro" | "premium" | "lifetime") => {
    setCreatingOrder(planId);
    try {
      const res = await fetch("/api/sepay/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId }),
      });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Không thể tạo đơn thanh toán.");
        return;
      }
      setPaymentStatus("pending");
      setPaymentOrder(data);
    } catch {
      alert("Lỗi kết nối máy chủ thanh toán.");
    } finally {
      setCreatingOrder(null);
    }
  };

  const copyText = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    setTimeout(() => setCopiedField(null), 1500);
  };

  const currentPlanId = isLoaded
    ? ((user?.publicMetadata?.plan as string) || "free")
    : "free";
  const startDate = user?.publicMetadata?.startDate as string | undefined;
  const endDate =
    (user?.publicMetadata?.endDate as string | undefined) ||
    (user?.publicMetadata?.proTrialExpiresAt
      ? new Date(user.publicMetadata.proTrialExpiresAt as number).toISOString()
      : undefined);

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
        {/* KHUNG HIỂN THỊ GÓI ĐANG SỞ HỮU */}
        {isLoaded && (
          <div className="max-w-3xl mx-auto mb-14 bg-white dark:bg-slate-900 rounded-3xl p-6 md:p-8 border border-emerald-500/30 shadow-xl shadow-emerald-500/5">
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
                    <strong>{currentPlanId === "lifetime" ? "Vĩnh viễn" : formatDate(endDate) || "Không giới hạn"}</strong>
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
            Mở khóa toàn bộ sức mạnh <br className="hidden md:block"/> của <span className="text-transparent bg-clip-text bg-linear-to-r from-blue-600 to-purple-600">Student Toolbox</span>
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-lg">
            Nâng cấp để có thêm nhiều lượt sử dụng AI, xử lý tài liệu không giới hạn và trải nghiệm tốc độ vượt trội.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-center">
          {plans.map((plan) => {
            const Icon = plan.icon;
            const isCurrent = plan.id === currentPlanId;
            const isDowngrade =
              (currentPlanId === "lifetime" && plan.id !== "lifetime") ||
              (currentPlanId === "premium" && (plan.id === "free" || plan.id === "pro")) ||
              (currentPlanId === "pro" && plan.id === "free");

            return (
              <div 
                key={plan.id}
                className={`relative bg-white dark:bg-slate-900 rounded-3xl p-8 border transition-all duration-300 ${
                  isCurrent
                    ? "border-emerald-500 ring-2 ring-emerald-500/20 shadow-2xl shadow-emerald-500/10"
                    : plan.popular 
                      ? "border-blue-500 shadow-2xl shadow-blue-500/10 scale-105 z-10" 
                      : "border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-lg"
                }`}
              >
                {isCurrent ? (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-emerald-500 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg">
                    Đang sở hữu
                  </div>
                ) : plan.popular && (
                  <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-linear-to-r from-blue-600 to-purple-600 text-white text-xs font-bold px-4 py-1.5 rounded-full shadow-lg">
                    Phổ biến nhất
                  </div>
                )}

                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-6 ${plan.bg} ${plan.color}`}>
                  <Icon size={28} />
                </div>

                <h3 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">{plan.name}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 min-h-10">{plan.description}</p>

                <div className="flex items-end gap-1 mb-8">
                  <span className="text-4xl font-extrabold text-slate-900 dark:text-white">{plan.price}</span>
                  <span className="text-slate-500 font-medium mb-1">{"period" in plan && plan.period ? plan.period : "đ / tháng"}</span>
                </div>

                <button 
                  disabled={isCurrent || isDowngrade || creatingOrder === plan.id}
                  className={`w-full py-4 rounded-xl font-bold transition-all mb-8 cursor-pointer flex items-center justify-center gap-2 ${
                    isCurrent || isDowngrade
                      ? "bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed"
                      : plan.buttonStyle
                  }`}
                  onClick={() => {
                    if (plan.id === "pro" || plan.id === "premium" || plan.id === "lifetime") {
                      handleBuyPlan(plan.id);
                    }
                  }}
                >
                  {creatingOrder === plan.id ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Đang tạo mã QR...</span>
                    </>
                  ) : isCurrent ? (
                    "Gói hiện tại"
                  ) : isDowngrade ? (
                    "Đã bao gồm"
                  ) : (
                    plan.buttonText
                  )}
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

      {/* MODAL THANH TOÁN QR SEPAY */}
      {paymentOrder && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 dark:border-slate-800 relative">
            <button
              onClick={() => setPaymentOrder(null)}
              className="absolute top-4 right-4 p-2 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition cursor-pointer"
              aria-label="Đóng"
            >
              <X size={18} />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-500/10 text-blue-600 flex items-center justify-center">
                <QrCode size={20} />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                  Thanh toán QR SePay
                </h3>
                <p className="text-xs text-slate-500">
                  Gói {paymentOrder.planId === "pro" ? "Pro (Sinh viên)" : "Premium"}
                </p>
              </div>
            </div>

            {paymentStatus === "paid" ? (
              <div className="py-8 text-center">
                <CheckCircle2 size={56} className="text-emerald-500 mx-auto mb-3" />
                <h4 className="text-xl font-bold text-slate-900 dark:text-white mb-1">
                  Thanh toán thành công!
                </h4>
                <p className="text-sm text-slate-500 mb-6">
                  Tài khoản của bạn đã được nâng cấp lên gói{" "}
                  <span className="font-bold uppercase text-blue-600">{paymentOrder.planId}</span>.
                </p>
                <button
                  onClick={() => setPaymentOrder(null)}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold transition cursor-pointer"
                >
                  Hoàn tất
                </button>
              </div>
            ) : (
              <>
                <div className="bg-slate-50 dark:bg-slate-950 rounded-2xl p-4 flex flex-col items-center border border-slate-100 dark:border-slate-800 mb-4">
                  <Image
                    src={paymentOrder.qrUrl}
                    alt="QR SePay"
                    width={224}
                    height={224}
                    unoptimized
                    className="w-56 h-56 object-contain rounded-xl bg-white p-2 shadow-xs"
                  />
                  <div className="mt-3 flex items-center gap-2 text-xs font-medium text-blue-600 dark:text-blue-400">
                    {paymentStatus === "pending" ? (
                      <>
                        <Loader2 size={14} className="animate-spin" />
                        <span>Đang chờ xác nhận chuyển khoản tự động...</span>
                      </>
                    ) : paymentStatus === "failed" ? (
                      <span className="text-rose-500">Giao dịch thất bại (số tiền chuyển khoản chưa đủ).</span>
                    ) : paymentStatus === "refunded" ? (
                      <span className="text-amber-500">Đơn hàng đã được hoàn tiền.</span>
                    ) : (
                      <span className="text-rose-500">Đơn thanh toán đã hết hạn.</span>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">Ngân hàng</span>
                    <span className="font-bold text-slate-900 dark:text-white">{paymentOrder.bankCode}</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">Số tài khoản</span>
                    <button
                      onClick={() => copyText(paymentOrder.accountNumber, "acc")}
                      className="inline-flex items-center gap-1.5 font-bold text-slate-900 dark:text-white hover:text-blue-600 cursor-pointer"
                    >
                      <span>{paymentOrder.accountNumber}</span>
                      <Copy size={13} />
                      {copiedField === "acc" && <span className="text-[11px] text-emerald-500">Đã chép</span>}
                    </button>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500">Số tiền</span>
                    <span className="font-bold text-blue-600">
                      {paymentOrder.amount.toLocaleString("vi-VN")}đ
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-slate-500">Nội dung CK</span>
                    <button
                      onClick={() => copyText(paymentOrder.orderCode, "code")}
                      className="inline-flex items-center gap-1.5 font-bold text-amber-600 hover:text-amber-500 cursor-pointer"
                    >
                      <span>{paymentOrder.orderCode}</span>
                      <Copy size={13} />
                      {copiedField === "code" && <span className="text-[11px] text-emerald-500">Đã chép</span>}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}