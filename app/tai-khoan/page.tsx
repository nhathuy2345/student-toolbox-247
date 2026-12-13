"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth, useClerk } from "@clerk/nextjs";
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  Crown,
  History,
  Infinity as InfinityIcon,
  Loader2,
  Receipt,
  Sparkles,
  Trash2,
  UserRound,
} from "lucide-react";
import { ExportResultBar } from "@/app/components/ExportResultBar";

interface OrderRecord {
  orderCode: string;
  planId: string;
  amount: number;
  status: "pending" | "paid" | "failed" | "expired" | "refunded";
  transactionId?: string;
  createdAt: string;
  paidAt?: string;
}

interface HistoryRecord {
  id: string;
  tool: string;
  title: string;
  inputPreview: string;
  output: string;
  createdAt: string;
}

interface AccountPayload {
  user: { id: string; email: string; name: string };
  plan: "free" | "pro" | "premium" | "lifetime";
  planName: string;
  startDate: string | null;
  endDate: string | null;
  termsVersion: string | null;
  termsAcceptedAt: string | null;
  quota: {
    aiTools: { used: number; limit: number; remaining: number };
    plagiarism: { used: number; limit: number; remaining: number };
  };
  orders: OrderRecord[];
  history: HistoryRecord[];
  storageBackend: "postgres" | "redis-persistent";
}

const STATUS_BADGE: Record<OrderRecord["status"], { label: string; cls: string }> = {
  paid: {
    label: "Đã thanh toán",
    cls: "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800",
  },
  pending: {
    label: "Chờ thanh toán",
    cls: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800",
  },
  failed: {
    label: "Thất bại",
    cls: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800",
  },
  expired: {
    label: "Hết hạn",
    cls: "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700",
  },
  refunded: {
    label: "Đã hoàn tiền",
    cls: "bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 border-purple-200 dark:border-purple-800",
  },
};

const PLAN_THEME = {
  free: {
    banner: "from-slate-800 via-slate-700 to-slate-900",
    chip: "bg-white/15 text-white",
    accent: "text-slate-600 dark:text-slate-300",
  },
  pro: {
    banner: "from-blue-700 via-indigo-600 to-violet-600",
    chip: "bg-white/15 text-white",
    accent: "text-blue-600",
  },
  premium: {
    banner: "from-amber-600 via-orange-500 to-rose-500",
    chip: "bg-white/15 text-white",
    accent: "text-amber-600",
  },
  lifetime: {
    banner: "from-emerald-700 via-teal-600 to-cyan-700",
    chip: "bg-amber-300/90 text-emerald-950",
    accent: "text-emerald-600",
  },
} as const;

function initials(name: string, email: string) {
  const source = name?.trim() || email.split("@")[0] || "ST";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

function QuotaMeter({
  used,
  limit,
  remaining,
  color,
}: {
  used: number;
  limit: number;
  remaining: number;
  color: "blue" | "emerald";
}) {
  const unlimited = limit >= 99999;
  const pct = unlimited ? 100 : Math.min(100, Math.round((used / Math.max(1, limit)) * 100));
  const bar =
    color === "blue"
      ? "bg-linear-to-r from-blue-500 to-indigo-500"
      : "bg-linear-to-r from-emerald-500 to-teal-500";

  return (
    <div className="space-y-3">
      <div className="flex items-end justify-between gap-3">
        <p className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {unlimited ? "Không giới hạn" : `${remaining} lượt còn`}
        </p>
        {unlimited ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
            <InfinityIcon size={12} /> ∞
          </span>
        ) : (
          <span className="text-xs font-semibold text-slate-400">{used}/{limit}</span>
        )}
      </div>
      <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <div className={`h-full rounded-full ${bar}`} style={{ width: `${unlimited ? 100 : pct}%` }} />
      </div>
      <p className="text-xs text-slate-500">
        {unlimited ? `Đã dùng ${used} lượt hôm nay` : `Đã dùng ${used} / ${limit} lượt hôm nay`}
      </p>
    </div>
  );
}

export default function AccountDashboardPage() {
  const { isLoaded, isSignedIn } = useAuth();
  const { openSignIn } = useClerk();
  const [data, setData] = useState<AccountPayload | null>(null);
  const [fetched, setFetched] = useState(false);
  const [activeTab, setActiveTab] = useState<"orders" | "history">("orders");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    let active = true;
    fetch("/api/account", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<AccountPayload>) : null))
      .then((payload) => {
        if (active) {
          if (payload) setData(payload);
          setFetched(true);
        }
      })
      .catch(() => {
        if (active) setFetched(true);
      });
    return () => {
      active = false;
    };
  }, [isLoaded, isSignedIn]);

  const loading = !isLoaded || (Boolean(isSignedIn) && !fetched);

  const handleDeleteHistory = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/history?id=${encodeURIComponent(id)}`, { method: "DELETE" });
      if (res.ok) {
        setData((prev) =>
          prev ? { ...prev, history: prev.history.filter((h) => h.id !== id) } : prev
        );
      }
    } finally {
      setDeletingId(null);
    }
  };

  if (!isLoaded || loading) {
    return (
      <div className="min-h-screen bg-[#f6f7fb] dark:bg-[#09090b] flex items-center justify-center">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="min-h-screen bg-[#f6f7fb] dark:bg-[#09090b] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-[28px] p-8 border border-slate-200/80 dark:border-slate-800 text-center space-y-4 shadow-sm">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-linear-to-br from-blue-600 to-violet-600 text-white flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Sparkles size={26} />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Tài khoản của tôi</h1>
          <p className="text-sm text-slate-500 leading-relaxed">
            Đăng nhập để xem gói dịch vụ, lượt dùng còn lại, lịch sử giao dịch SePay và kết quả AI đã lưu.
          </p>
          <button
            onClick={() => openSignIn({})}
            className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition cursor-pointer"
          >
            Đăng nhập ngay
          </button>
          <Link href="/" className="block text-xs text-slate-500 hover:underline">
            Quay lại trang chủ
          </Link>
        </div>
      </div>
    );
  }

  const theme = PLAN_THEME[data?.plan || "free"];
  const displayName = data?.user.name?.trim() || data?.user.email.split("@")[0] || "bạn";
  const headerCta =
    data?.plan === "free" ? "Nâng cấp gói" : data?.plan === "lifetime" ? "Xem các gói" : "Gia hạn / Đổi gói";

  return (
    <div className="min-h-screen bg-[#f6f7fb] dark:bg-[#09090b] pb-20">
      <header className="sticky top-0 z-40 border-b border-slate-200/60 dark:border-slate-800/50 bg-white/75 dark:bg-[#09090b]/75 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Link
              href="/"
              className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0"
              aria-label="Về trang chủ"
            >
              <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
            </Link>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
                Tài khoản của tôi
              </h1>
              <p className="hidden sm:block text-[11px] text-slate-400 truncate">Quản lý gói, hạn mức và lịch sử</p>
            </div>
          </div>
          <Link
            href="/nang-cap"
            className="shrink-0 px-3.5 py-2 rounded-full bg-linear-to-r from-amber-500 to-orange-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm shadow-orange-500/20 hover:opacity-90 transition"
          >
            <Crown size={14} /> {headerCta}
          </Link>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 sm:pt-8 space-y-6">
        {data && (
          <>
            <section
              className={`relative overflow-hidden rounded-[28px] bg-linear-to-br ${theme.banner} text-white p-6 sm:p-8 shadow-xl shadow-slate-900/10`}
            >
              <div className="absolute -right-10 -top-16 w-56 h-56 rounded-full bg-white/10 blur-2xl" />
              <div className="absolute right-10 -bottom-20 w-48 h-48 rounded-full bg-black/10 blur-2xl" />
              <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
                <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur-sm border border-white/20 flex items-center justify-center text-xl font-extrabold tracking-wide">
                  {initials(data.user.name, data.user.email)}
                </div>
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${theme.chip}`}>
                      <Crown size={12} /> Gói hiện tại
                    </span>
                    {data.plan === "lifetime" && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/15 text-[11px] font-bold">
                        Trọn đời
                      </span>
                    )}
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{data.planName}</h2>
                  <p className="text-sm text-white/80">Xin chào, {displayName}</p>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/75">
                    <span className="truncate">{data.user.email}</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar size={12} />
                      {data.plan === "lifetime"
                        ? "Hiệu lực vĩnh viễn"
                        : data.endDate
                        ? `Hết hạn ${new Date(data.endDate).toLocaleDateString("vi-VN")}`
                        : "Gói miễn phí mặc định"}
                    </span>
                    {data.termsVersion && (
                      <span>
                        Điều khoản v{data.termsVersion}
                        {data.termsAcceptedAt
                          ? ` · ${new Date(data.termsAcceptedAt).toLocaleDateString("vi-VN")}`
                          : ""}
                      </span>
                    )}
                  </div>
                </div>
                {data.plan !== "lifetime" && (
                  <Link
                    href="/nang-cap"
                    className="self-start sm:self-center px-4 py-2.5 rounded-2xl bg-white text-slate-900 text-xs font-bold hover:bg-white/90 transition"
                  >
                    {data.plan === "free" ? "Nâng cấp ngay" : "Gia hạn / đổi gói"}
                  </Link>
                )}
              </div>
            </section>

            <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-white dark:bg-slate-900 rounded-[24px] p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 flex items-center justify-center">
                      <Sparkles size={16} />
                    </span>
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-100">Công cụ AI hôm nay</span>
                  </div>
                </div>
                <QuotaMeter
                  used={data.quota.aiTools.used}
                  limit={data.quota.aiTools.limit}
                  remaining={data.quota.aiTools.remaining}
                  color="blue"
                />
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-[24px] p-5 sm:p-6 border border-slate-200/80 dark:border-slate-800 shadow-sm">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 flex items-center justify-center">
                      <CheckCircle2 size={16} />
                    </span>
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-100">Kiểm tra đạo văn</span>
                  </div>
                </div>
                <QuotaMeter
                  used={data.quota.plagiarism.used}
                  limit={data.quota.plagiarism.limit}
                  remaining={data.quota.plagiarism.remaining}
                  color="emerald"
                />
              </div>
            </section>

            <section className="bg-white dark:bg-slate-900 rounded-[28px] border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="p-3 sm:p-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex p-1 rounded-2xl bg-slate-100/80 dark:bg-slate-800/70">
                  <button
                    onClick={() => setActiveTab("orders")}
                    className={`flex-1 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                      activeTab === "orders"
                        ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    <Receipt size={15} /> Giao dịch
                    <span
                      className={`min-w-5 h-5 px-1.5 rounded-full text-[10px] leading-5 ${
                        activeTab === "orders"
                          ? "bg-blue-600 text-white"
                          : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {data.orders.length}
                    </span>
                  </button>
                  <button
                    onClick={() => setActiveTab("history")}
                    className={`flex-1 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
                      activeTab === "history"
                        ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
                    }`}
                  >
                    <History size={15} /> Kết quả AI
                    <span
                      className={`min-w-5 h-5 px-1.5 rounded-full text-[10px] leading-5 ${
                        activeTab === "history"
                          ? "bg-blue-600 text-white"
                          : "bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300"
                      }`}
                    >
                      {data.history.length}
                    </span>
                  </button>
                </div>
              </div>

              {activeTab === "orders" &&
                (data.orders.length === 0 ? (
                  <div className="px-6 py-14 text-center">
                    <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-slate-50 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
                      <Receipt size={26} />
                    </div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">Chưa có giao dịch nào</p>
                    <p className="mt-1.5 text-sm text-slate-500 max-w-sm mx-auto">
                      Khi bạn thanh toán qua SePay, mã đơn và trạng thái sẽ hiện tại đây.
                    </p>
                    {data.plan !== "lifetime" && (
                      <Link
                        href="/nang-cap"
                        className="inline-flex mt-5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
                      >
                        Xem bảng giá
                      </Link>
                    )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="text-[11px] uppercase tracking-wider text-slate-400">
                          <th className="py-3 px-5 font-bold">Mã đơn</th>
                          <th className="py-3 px-5 font-bold">Gói</th>
                          <th className="py-3 px-5 font-bold">Số tiền</th>
                          <th className="py-3 px-5 font-bold">Trạng thái</th>
                          <th className="py-3 px-5 font-bold">Mã GD</th>
                          <th className="py-3 px-5 font-bold">Thời gian</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {data.orders.map((ord) => {
                          const badge = STATUS_BADGE[ord.status] || STATUS_BADGE.pending;
                          return (
                            <tr key={ord.orderCode} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40">
                              <td className="py-3.5 px-5 font-mono font-bold text-slate-900 dark:text-white">
                                {ord.orderCode}
                              </td>
                              <td className="py-3.5 px-5 uppercase font-semibold text-blue-600">{ord.planId}</td>
                              <td className="py-3.5 px-5 font-semibold">
                                {ord.amount.toLocaleString("vi-VN")}đ
                              </td>
                              <td className="py-3.5 px-5">
                                <span
                                  className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold border ${badge.cls}`}
                                >
                                  {badge.label}
                                </span>
                              </td>
                              <td className="py-3.5 px-5 font-mono text-xs text-slate-500">
                                {ord.transactionId || "—"}
                              </td>
                              <td className="py-3.5 px-5 text-xs text-slate-500">
                                {new Date(ord.createdAt).toLocaleString("vi-VN")}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ))}

              {activeTab === "history" &&
                (data.history.length === 0 ? (
                  <div className="px-6 py-14 text-center">
                    <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-slate-50 dark:bg-slate-800 text-slate-400 flex items-center justify-center">
                      <History size={26} />
                    </div>
                    <p className="font-bold text-slate-800 dark:text-slate-100">Chưa lưu kết quả AI</p>
                    <p className="mt-1.5 text-sm text-slate-500 max-w-sm mx-auto">
                      Kết quả từ Trợ lý AI hoặc Viết lách sẽ tự động xuất hiện ở đây.
                    </p>
                    <Link
                      href="/"
                      className="inline-flex mt-5 px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 text-xs font-bold"
                    >
                      Dùng công cụ ngay
                    </Link>
                  </div>
                ) : (
                  <div className="p-4 sm:p-5 space-y-4">
                    {data.history.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-2xl p-5 border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 space-y-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-300 text-xs font-bold">
                              {item.tool}
                            </span>
                            <h3 className="font-bold text-slate-900 dark:text-white text-sm truncate">
                              {item.title}
                            </h3>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-400 flex items-center gap-1">
                              <Clock size={12} /> {new Date(item.createdAt).toLocaleString("vi-VN")}
                            </span>
                            <button
                              onClick={() => handleDeleteHistory(item.id)}
                              disabled={deletingId === item.id}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition cursor-pointer"
                              title="Xóa"
                            >
                              {deletingId === item.id ? (
                                <Loader2 size={14} className="animate-spin" />
                              ) : (
                                <Trash2 size={14} />
                              )}
                            </button>
                          </div>
                        </div>
                        {item.inputPreview && (
                          <p className="text-xs text-slate-500 bg-white dark:bg-slate-900 px-3 py-2 rounded-xl border border-slate-100 dark:border-slate-800">
                            Đầu vào: {item.inputPreview}
                          </p>
                        )}
                        <div className="text-sm text-slate-700 dark:text-slate-200 whitespace-pre-wrap max-h-60 overflow-y-auto leading-relaxed">
                          {item.output}
                        </div>
                        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex justify-end">
                          <ExportResultBar content={item.output} title={item.title} filename={item.id} />
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
            </section>
          </>
        )}

        {!data && (
          <div className="bg-white dark:bg-slate-900 rounded-[28px] p-10 border border-slate-200 dark:border-slate-800 text-center space-y-3">
            <UserRound className="mx-auto text-slate-300" size={32} />
            <p className="font-bold text-slate-800 dark:text-white">Không tải được thông tin tài khoản</p>
            <p className="text-sm text-slate-500">Thử tải lại trang hoặc đăng nhập lại.</p>
          </div>
        )}
      </main>
    </div>
  );
}
