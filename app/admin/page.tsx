"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { AdminAuthGate } from "@/app/components/AdminAuthGate";
import {
  ArrowLeft,
  Shield,
  Wrench,
  CreditCard,
  Users,
  MessageSquareHeart,
  RefreshCw,
  Check,
  XCircle,
  CalendarPlus,
  Save,
  Receipt,
  AlertTriangle,
  Play,
} from "lucide-react";

interface ToolConfig {
  id: string;
  name: string;
  href: string;
  enabled: boolean;
}

interface PlanConfig {
  id: "free" | "pro" | "premium";
  name: string;
  price: string;
  description: string;
}

interface CustomerUser {
  id: string;
  name: string;
  email: string;
  plan: string;
  startDate: string;
  endDate: string | null;
}

interface SepayOrderRow {
  orderCode: string;
  userId: string;
  planId: string;
  amount: number;
  status: string;
  transactionId?: string;
  createdAt: string;
  expiresAt?: string;
}

interface WebhookLogRow {
  logId: string;
  receivedAt: string;
  authValid: boolean;
  outcome: string;
  transactionId?: string;
  orderCode?: string;
  transferAmount?: number;
}

type AdminTab = "tools" | "plans" | "users" | "sepay";

export default function AdminDashboardPage() {
  return (
    <AdminAuthGate>
      <AdminDashboardContent />
    </AdminAuthGate>
  );
}

function AdminDashboardContent() {
  const [activeTab, setActiveTab] = useState<AdminTab>("tools");
  const [tools, setTools] = useState<ToolConfig[]>([]);
  const [plans, setPlans] = useState<PlanConfig[]>([]);
  const [users, setUsers] = useState<CustomerUser[]>([]);
  const [sepayOrders, setSepayOrders] = useState<SepayOrderRow[]>([]);
  const [webhookLogs, setWebhookLogs] = useState<WebhookLogRow[]>([]);
  const [sepayConfig, setSepayConfig] = useState({
    webhookApiKeyConfigured: true,
    webhookHmacConfigured: false,
    transactionsApiConfigured: true,
  });
  const [reconciling, setReconciling] = useState(false);
  const [reconcileSummary, setReconcileSummary] = useState<string>("");
  const [nowMs, setNowMs] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [extendDaysMap, setExtendDaysMap] = useState<Record<string, number>>({});
  const [toast, setToast] = useState("");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2500);
  };

  const loadData = useCallback(async () => {
    try {
      const [cfgRes, usrRes, sepayRes] = await Promise.all([
        fetch("/api/admin/config"),
        fetch("/api/admin/users"),
        fetch("/api/sepay/reconcile?logs=1"),
      ]);
      if (cfgRes.ok) {
        const cfg = await cfgRes.json();
        setTools(cfg.tools || []);
        setPlans(cfg.plans || []);
      }
      if (usrRes.ok) {
        const usr = await usrRes.json();
        setUsers(usr.users || []);
      }
      if (sepayRes.ok) {
        const sepay = await sepayRes.json();
        setSepayOrders(sepay.orders || []);
        setWebhookLogs(sepay.webhookLogs || []);
        if (sepay.config) {
          setSepayConfig({
            webhookApiKeyConfigured: Boolean(sepay.config.webhookApiKeyConfigured),
            webhookHmacConfigured: Boolean(sepay.config.webhookHmacConfigured),
            transactionsApiConfigured: Boolean(sepay.config.transactionsApiConfigured),
          });
        }
      }
      setNowMs(Date.now());
    } finally {
      setIsLoading(false);
    }
  }, []);

  const refreshData = async () => {
    setIsLoading(true);
    await loadData();
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleTool = async (toolId: string, enabled: boolean) => {
    setSavingId(toolId);
    try {
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "toggle_tool", toolId, enabled }),
      });
      if (res.ok) {
        setTools((prev) => prev.map((t) => (t.id === toolId ? { ...t, enabled } : t)));
        showToast(enabled ? "Đã mở công cụ" : "Đã đóng công cụ");
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleSavePlan = async (plan: PlanConfig) => {
    setSavingId(plan.id);
    try {
      const res = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_plan",
          planId: plan.id,
          name: plan.name,
          price: plan.price,
          description: plan.description,
        }),
      });
      if (res.ok) {
        showToast(`Đã lưu gói ${plan.name}`);
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleCancelUserPlan = async (targetUserId: string) => {
    setSavingId(targetUserId);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "cancel", targetUserId }),
      });
      if (res.ok) {
        showToast("Đã hủy gói khách hàng về Free");
        await refreshData();
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleExtendUserPlan = async (targetUserId: string, days: number) => {
    setSavingId(targetUserId);
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "extend", targetUserId, days }),
      });
      if (res.ok) {
        showToast(`Đã gia hạn thêm ${days} ngày`);
        await refreshData();
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleRunReconcile = async () => {
    setReconciling(true);
    setReconcileSummary("");
    try {
      const res = await fetch("/api/sepay/reconcile", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setReconcileSummary(
          `Đã kiểm tra ${data.checkedOrders} đơn • Nâng cấp bù: ${data.matchedAndUpgraded} • Đánh dấu hết hạn: ${data.expiredMarked}`
        );
        showToast("Đã chạy đối soát SePay xong");
        await refreshData();
      } else {
        showToast(data.error || "Lỗi chạy đối soát");
      }
    } finally {
      setReconciling(false);
    }
  };

  const stalePendingOrders = sepayOrders.filter(
    (o) => o.status === "pending" && nowMs > 0 && nowMs - Date.parse(o.createdAt) > 30 * 60 * 1000
  );

  return (
    <div className="min-h-screen bg-[#fafafa] dark:bg-[#09090b] font-sans pb-16">
      <header className="sticky top-0 z-40 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/70 dark:bg-[#09090b]/70 backdrop-blur-xl">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition">
              <ArrowLeft size={20} className="text-slate-600 dark:text-slate-300" />
            </Link>
            <h1 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Shield size={18} className="text-indigo-500" /> Trang Quản trị Admin
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/admin/feedback"
              className="px-3.5 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-xs font-bold transition flex items-center gap-1.5"
            >
              <MessageSquareHeart size={14} /> Xem Góp ý
            </Link>
            <button
              onClick={refreshData}
              disabled={isLoading}
              className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 transition flex items-center gap-1.5"
            >
              <RefreshCw size={14} className={isLoading ? "animate-spin" : ""} /> Làm mới
            </button>
          </div>
        </div>
      </header>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold shadow-lg flex items-center gap-2">
          <Check size={15} /> {toast}
        </div>
      )}

      <main className="max-w-6xl mx-auto px-6 pt-8 space-y-6">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2 bg-white dark:bg-slate-900 p-1.5 rounded-2xl border border-slate-200 dark:border-slate-800 w-fit">
          <button
            onClick={() => setActiveTab("tools")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
              activeTab === "tools"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Wrench size={15} /> Quản lý Công cụ
          </button>
          <button
            onClick={() => setActiveTab("plans")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
              activeTab === "plans"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <CreditCard size={15} /> Chỉnh sửa Gói mua
          </button>
          <button
            onClick={() => setActiveTab("users")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
              activeTab === "users"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Users size={15} /> Tài khoản & Gói đăng ký ({users.length})
          </button>
          <button
            onClick={() => setActiveTab("sepay")}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
              activeTab === "sepay"
                ? "bg-indigo-600 text-white shadow-sm"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <Receipt size={15} /> SePay &amp; Đối soát ({sepayOrders.length})
            {stalePendingOrders.length > 0 && (
              <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px]">
                {stalePendingOrders.length}
              </span>
            )}
          </button>
        </div>

        {/* TAB 1: QUẢN LÝ CÔNG CỤ */}
        {activeTab === "tools" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tools.map((tool) => (
              <div
                key={tool.id}
                className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between gap-4"
              >
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm">{tool.name}</h3>
                  <p className="text-xs text-slate-400 mt-0.5">{tool.href}</p>
                </div>

                <button
                  onClick={() => handleToggleTool(tool.id, !tool.enabled)}
                  disabled={savingId === tool.id}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                    tool.enabled
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25"
                      : "bg-rose-500/15 text-rose-600 dark:text-rose-400 hover:bg-rose-500/25"
                  }`}
                >
                  {tool.enabled ? "Đang mở" : "Đang đóng"}
                </button>
              </div>
            ))}
          </div>
        )}

        {/* TAB 2: CHỈNH SỬA GÓI MUA */}
        {activeTab === "plans" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {plans.map((plan) => (
              <div
                key={plan.id}
                className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-300">
                    ID: {plan.id}
                  </span>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-500">Tên gói</label>
                    <input
                      type="text"
                      value={plan.name}
                      onChange={(e) =>
                        setPlans((prev) =>
                          prev.map((p) => (p.id === plan.id ? { ...p, name: e.target.value } : p))
                        )
                      }
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-500">Giá hiển thị</label>
                    <input
                      type="text"
                      value={plan.price}
                      onChange={(e) =>
                        setPlans((prev) =>
                          prev.map((p) => (p.id === plan.id ? { ...p, price: e.target.value } : p))
                        )
                      }
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-500">Mô tả</label>
                    <textarea
                      rows={2}
                      value={plan.description}
                      onChange={(e) =>
                        setPlans((prev) =>
                          prev.map((p) =>
                            p.id === plan.id ? { ...p, description: e.target.value } : p
                          )
                        )
                      }
                      className="w-full mt-1 px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 resize-none"
                    />
                  </div>
                </div>

                <button
                  onClick={() => handleSavePlan(plan)}
                  disabled={savingId === plan.id}
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition flex items-center justify-center gap-1.5"
                >
                  <Save size={14} /> Lưu thay đổi
                </button>
              </div>
            ))}
          </div>
        )}

        {/* TAB 3: TÀI KHOẢN & GÓI ĐĂNG KÝ */}
        {activeTab === "users" && (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <th className="py-3.5 px-5">Khách hàng</th>
                    <th className="py-3.5 px-4">Gói hiện tại</th>
                    <th className="py-3.5 px-4">Hạn sử dụng</th>
                    <th className="py-3.5 px-5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {users.map((u) => {
                    const daysToAdd = extendDaysMap[u.id] ?? 30;
                    return (
                      <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                        <td className="py-4 px-5">
                          <div className="font-bold text-slate-900 dark:text-white">{u.name}</div>
                          <div className="text-xs text-slate-400">{u.email}</div>
                        </td>
                        <td className="py-4 px-4">
                          <span
                            className={`px-2.5 py-1 rounded-full text-xs font-extrabold uppercase ${
                              u.plan === "premium"
                                ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                                : u.plan === "pro"
                                ? "bg-indigo-500/15 text-indigo-600 dark:text-indigo-400"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                            }`}
                          >
                            {u.plan}
                          </span>
                        </td>
                        <td className="py-4 px-4 text-xs text-slate-600 dark:text-slate-300">
                          {u.endDate
                            ? new Date(u.endDate).toLocaleDateString("vi-VN")
                            : u.plan === "free"
                            ? "—"
                            : "Không giới hạn"}
                        </td>
                        <td className="py-4 px-5">
                          <div className="flex items-center justify-end gap-2 flex-wrap">
                            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 rounded-xl p-1">
                              <input
                                type="number"
                                min={1}
                                value={daysToAdd}
                                onChange={(e) =>
                                  setExtendDaysMap((prev) => ({
                                    ...prev,
                                    [u.id]: Math.max(1, Number(e.target.value)),
                                  }))
                                }
                                className="w-14 px-2 py-1 text-xs font-bold bg-white dark:bg-slate-900 rounded-lg text-center text-slate-800 dark:text-white focus:outline-none"
                              />
                              <span className="text-[11px] text-slate-500 pr-1">ngày</span>
                              <button
                                onClick={() => handleExtendUserPlan(u.id, daysToAdd)}
                                disabled={savingId === u.id}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition flex items-center gap-1"
                              >
                                <CalendarPlus size={13} /> Gia hạn
                              </button>
                            </div>

                            {u.plan !== "free" && (
                              <button
                                onClick={() => handleCancelUserPlan(u.id)}
                                disabled={savingId === u.id}
                                className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-xs font-bold transition flex items-center gap-1"
                              >
                                <XCircle size={13} /> Hủy gói
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: SEPAY & ĐỐI SOÁT */}
        {activeTab === "sepay" && (
          <div className="space-y-6">
            {sepayConfig &&
              !sepayConfig.webhookApiKeyConfigured &&
              !sepayConfig.webhookHmacConfigured && (
              <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-sm text-rose-900 dark:text-rose-200">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle size={18} className="text-rose-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Webhook SePay đang bị từ chối vì thiếu secret trên server.</p>
                    <p className="mt-1 text-xs leading-5">
                      Thêm biến môi trường <code className="font-mono">SEPAY_WEBHOOK_API_KEY</code> (trùng API Key đã
                      cấu hình trên dashboard SePay) rồi redeploy. Đơn PENDING sẽ không tự paid cho đến khi webhook
                      được nhận hoặc bạn chạy đối soát.
                    </p>
                  </div>
                </div>
              </div>
            )}
            {sepayConfig && !sepayConfig.transactionsApiConfigured && (
              <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm text-slate-700 dark:text-slate-300">
                Đối soát tự động cần <code className="font-mono">SEPAY_API_TOKEN</code> để đọc lịch sử giao dịch SePay.
                Hiện token này chưa được cấu hình nên nút đối soát chỉ hết hạn đơn, không bù thanh toán bị miss.
              </div>
            )}
            {stalePendingOrders.length > 0 && (
              <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 flex flex-wrap items-center justify-between gap-3 text-sm text-amber-900 dark:text-amber-200">
                <div className="flex items-center gap-2.5">
                  <AlertTriangle size={18} className="text-amber-600 shrink-0" />
                  <span>
                    Cảnh báo: Có <strong>{stalePendingOrders.length}</strong> đơn hàng{" "}
                    <code>pending</code> quá 30 phút chưa được xử lý hoặc hết hạn.
                  </span>
                </div>
                <button
                  onClick={handleRunReconcile}
                  disabled={reconciling}
                  className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold transition cursor-pointer"
                >
                  Đối soát ngay
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xs">
              <div>
                <h2 className="font-bold text-slate-900 dark:text-white text-base">
                  Đối soát giao dịch SePay
                </h2>
                <p className="text-xs text-slate-500">
                  {reconcileSummary ||
                    "Quét các đơn hàng đang chờ và đối chiếu với lịch sử giao dịch SePay API để bù webhook bị miss."}
                </p>
              </div>
              <button
                onClick={handleRunReconcile}
                disabled={reconciling}
                className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-2 transition disabled:opacity-50 cursor-pointer"
              >
                {reconciling ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : (
                  <Play size={14} />
                )}
                {reconciling ? "Đang đối soát..." : "Chạy đối soát ngay"}
              </button>
            </div>

            {/* Danh sách đơn hàng */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 font-bold text-sm text-slate-900 dark:text-white">
                Danh sách đơn hàng SePay ({sepayOrders.length})
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 text-xs font-bold uppercase text-slate-500">
                      <th className="py-3 px-4">Mã đơn</th>
                      <th className="py-3 px-4">Gói / Tiền</th>
                      <th className="py-3 px-4">Trạng thái</th>
                      <th className="py-3 px-4">Mã GD</th>
                      <th className="py-3 px-4">Tạo lúc</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {sepayOrders.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-xs text-slate-400">
                          Chưa có đơn hàng nào.
                        </td>
                      </tr>
                    ) : (
                      sepayOrders.map((ord) => {
                        const isStale =
                          ord.status === "pending" &&
                          nowMs > 0 &&
                          nowMs - Date.parse(ord.createdAt) > 30 * 60 * 1000;
                        return (
                          <tr key={ord.orderCode} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                            <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                              {ord.orderCode}
                              <div className="text-[11px] font-normal text-slate-400 truncate max-w-[160px]">
                                {ord.userId}
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <span className="uppercase font-bold text-indigo-600">{ord.planId}</span>{" "}
                              <span className="text-xs text-slate-500">
                                ({ord.amount.toLocaleString("vi-VN")}đ)
                              </span>
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`px-2.5 py-1 rounded-full text-xs font-bold uppercase ${
                                  ord.status === "paid"
                                    ? "bg-emerald-500/15 text-emerald-600"
                                    : ord.status === "pending"
                                    ? "bg-amber-500/15 text-amber-600"
                                    : ord.status === "failed" || ord.status === "refunded"
                                    ? "bg-rose-500/15 text-rose-600"
                                    : "bg-slate-100 dark:bg-slate-800 text-slate-500"
                                }`}
                              >
                                {ord.status}
                              </span>
                              {isStale && (
                                <span className="ml-2 text-[11px] font-bold text-rose-600">
                                  &gt; 30p
                                </span>
                              )}
                            </td>
                            <td className="py-3 px-4 font-mono text-xs text-slate-500">
                              {ord.transactionId || "—"}
                            </td>
                            <td className="py-3 px-4 text-xs text-slate-500">
                              {new Date(ord.createdAt).toLocaleString("vi-VN")}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Webhook Logs */}
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 font-bold text-sm text-slate-900 dark:text-white">
                Webhook Logs gần đây ({webhookLogs.length})
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 font-bold uppercase text-slate-500">
                      <th className="py-3 px-4">Thời gian</th>
                      <th className="py-3 px-4">Auth</th>
                      <th className="py-3 px-4">Kết quả</th>
                      <th className="py-3 px-4">Mã đơn</th>
                      <th className="py-3 px-4">Số tiền</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {webhookLogs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400">
                          Chưa có webhook log nào.
                        </td>
                      </tr>
                    ) : (
                      webhookLogs.map((log) => (
                        <tr key={log.logId}>
                          <td className="py-2.5 px-4 text-slate-500">
                            {new Date(log.receivedAt).toLocaleString("vi-VN")}
                          </td>
                          <td className="py-2.5 px-4">
                            <span className={log.authValid ? "text-emerald-600 font-bold" : "text-rose-600 font-bold"}>
                              {log.authValid ? "OK" : "REJECT"}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 font-mono">{log.outcome}</td>
                          <td className="py-2.5 px-4 font-mono">{log.orderCode || "—"}</td>
                          <td className="py-2.5 px-4">
                            {log.transferAmount ? `${log.transferAmount.toLocaleString("vi-VN")}đ` : "—"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
