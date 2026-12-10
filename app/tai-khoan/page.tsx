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
  Database,
  History,
  Loader2,
  Receipt,
  Sparkles,
  Trash2,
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
      <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] flex items-center justify-center">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-3xl p-8 border border-slate-200 dark:border-slate-800 text-center space-y-4 shadow-sm">
          <Sparkles className="mx-auto text-blue-600" size={36} />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Tài khoản của tôi</h1>
          <p className="text-sm text-slate-500">
            Đăng nhập để xem gói dịch vụ, lượt dùng còn lại, lịch sử giao dịch SePay và kết quả AI đã lưu.
          </p>
          <button
            onClick={() => openSignIn({})}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold transition cursor-pointer"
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

  const aiPct = data
    ? Math.min(100, Math.round((data.quota.aiTools.used / Math.max(1, data.quota.aiTools.limit)) * 100))
    : 0;
  const plagPct = data
    ? Math.min(100, Math.round((data.quota.plagiarism.used / Math.max(1, data.quota.plagiarism.limit)) * 100))
    : 0;

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] pb-20">
      <header className="sticky top-0 z-40 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/70 dark:bg-[#09090b]/70 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
              <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
            </Link>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white">Tài khoản của tôi</h1>
          </div>
          <Link
            href="/nang-cap"
            className="px-4 py-2 rounded-xl bg-linear-to-r from-amber-500 to-orange-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm hover:opacity-90 transition"
          >
            <Crown size={14} /> {data?.plan === "free" ? "Nâng cấp gói" : "Gia hạn / Đổi gói"}
          </Link>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 pt-8 space-y-6">
        {data && (
          <>
            {/* Top summary cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Plan card */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Gói hiện tại</span>
                  <Crown size={18} className="text-amber-500" />
                </div>
                <div className="text-2xl font-extrabold text-slate-900 dark:text-white">{data.planName}</div>
                <div className="text-xs text-slate-500 space-y-1">
                  <p>{data.user.email}</p>
                  <p className="flex items-center gap-1.5">
                    <Calendar size={13} />
                    {data.plan === "lifetime"
                      ? "Hiệu lực: Vĩnh viễn"
                      : data.endDate
                      ? `Hết hạn: ${new Date(data.endDate).toLocaleDateString("vi-VN")}`
                      : "Gói miễn phí mặc định"}
                  </p>
                  {data.termsVersion && (
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                      Điều khoản v{data.termsVersion} •{" "}
                      {data.termsAcceptedAt
                        ? new Date(data.termsAcceptedAt).toLocaleDateString("vi-VN")
                        : "Đã xác nhận"}
                    </p>
                  )}
                </div>
                <Link
                  href="/nang-cap"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline pt-1"
                >
                  {data.plan === "free" ? "Nâng cấp lên Pro/Premium →" : "Gia hạn hoặc nâng cấp →"}
                </Link>
              </div>

              {/* AI Tools Quota */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Công cụ AI hôm nay</span>
                  <Sparkles size={18} className="text-blue-500" />
                </div>
                <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {data.quota.aiTools.limit >= 99999
                    ? "Không giới hạn"
                    : `${data.quota.aiTools.remaining} / ${data.quota.aiTools.limit} lượt còn`}
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-blue-600 rounded-full transition-all"
                    style={{ width: `${data.quota.aiTools.limit >= 99999 ? 8 : aiPct}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500">
                  Đã dùng {data.quota.aiTools.used} lượt hôm nay (đồng bộ từ Redis quota).
                </p>
              </div>

              {/* Plagiarism Quota + Storage layer */}
              <div className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-400">Kiểm tra đạo văn</span>
                  <CheckCircle2 size={18} className="text-emerald-500" />
                </div>
                <div className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {data.quota.plagiarism.limit >= 99999
                    ? "Không giới hạn"
                    : `${data.quota.plagiarism.remaining} / ${data.quota.plagiarism.limit} lượt còn`}
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 rounded-full transition-all"
                    style={{ width: `${data.quota.plagiarism.limit >= 99999 ? 8 : plagPct}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Database size={12} /> Tầng lưu trữ dài hạn:{" "}
                  <strong>{data.storageBackend === "postgres" ? "PostgreSQL" : "Redis Persistent"}</strong>
                </p>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-2 bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 w-fit">
              <button
                onClick={() => setActiveTab("orders")}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                  activeTab === "orders"
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <Receipt size={15} /> Lịch sử giao dịch ({data.orders.length})
              </button>
              <button
                onClick={() => setActiveTab("history")}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
                  activeTab === "history"
                    ? "bg-blue-600 text-white"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                <History size={15} /> Lịch sử kết quả AI ({data.history.length})
              </button>
            </div>

            {/* Orders Tab */}
            {activeTab === "orders" && (
              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs">
                {data.orders.length === 0 ? (
                  <div className="p-10 text-center text-sm text-slate-500">
                    Bạn chưa có giao dịch thanh toán SePay nào.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-400">
                          <th className="py-3.5 px-5">Mã đơn</th>
                          <th className="py-3.5 px-5">Gói</th>
                          <th className="py-3.5 px-5">Số tiền</th>
                          <th className="py-3.5 px-5">Trạng thái</th>
                          <th className="py-3.5 px-5">Mã GD SePay</th>
                          <th className="py-3.5 px-5">Thời gian</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                        {data.orders.map((ord) => {
                          const badge = STATUS_BADGE[ord.status] || STATUS_BADGE.pending;
                          return (
                            <tr key={ord.orderCode} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                              <td className="py-3.5 px-5 font-mono font-bold text-slate-900 dark:text-white">
                                {ord.orderCode}
                              </td>
                              <td className="py-3.5 px-5 uppercase font-semibold text-blue-600">{ord.planId}</td>
                              <td className="py-3.5 px-5 font-semibold">
                                {ord.amount.toLocaleString("vi-VN")}đ
                              </td>
                              <td className="py-3.5 px-5">
                                <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold border ${badge.cls}`}>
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
                )}
              </div>
            )}

            {/* AI History Tab */}
            {activeTab === "history" && (
              <div className="space-y-4">
                {data.history.length === 0 ? (
                  <div className="bg-white dark:bg-slate-900 rounded-3xl p-10 border border-slate-200 dark:border-slate-800 text-center text-sm text-slate-500">
                    Chưa có kết quả AI nào được lưu. Khi sử dụng Trợ lý AI hoặc Viết lách, kết quả sẽ tự động lưu tại đây.
                  </div>
                ) : (
                  data.history.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white dark:bg-slate-900 rounded-3xl p-6 border border-slate-200 dark:border-slate-800 shadow-xs space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <span className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-300 text-xs font-bold">
                            {item.tool}
                          </span>
                          <h3 className="font-bold text-slate-900 dark:text-white text-sm">{item.title}</h3>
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
                        <p className="text-xs text-slate-500 bg-slate-50 dark:bg-slate-950 px-3 py-2 rounded-xl border border-slate-100 dark:border-slate-800">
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
                  ))
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
